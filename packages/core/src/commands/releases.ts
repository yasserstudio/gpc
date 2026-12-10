import { stat } from "node:fs/promises";
import { extname } from "node:path";
import { readReleaseNotesForVersion } from "../utils/release-notes.js";
import type {
  PlayApiClient,
  Release,
  Track,
  ExternallyHostedApk,
  ExternallyHostedApkResponse,
  UploadProgressEvent,
  ResumableUploadOptions,
  EditCommitOptions,
  DeobfuscationFileType,
} from "@gpc-cli/api";
import type { AppEdit } from "@gpc-cli/api";
import { PlayApiError } from "@gpc-cli/api";
import { GpcError } from "../errors.js";
import { validateUploadFile } from "../utils/file-validation.js";
import { validateAndCommit, commitWithRescue } from "../utils/edit-helpers.js";
import { findBundle } from "./bundles.js";

const BUNDLE_POLL_BACKOFF = [2_000, 3_000, 5_000, 8_000, 13_000, 21_000, 34_000];
const REVIEW_PENDING_NEXT_STEP = "Send for review from Google Play Console > Publishing overview";

/**
 * Status and userFraction for a release, validated before any API call.
 * Google accepts userFraction only in (0, 1) and only with status "inProgress"
 * or "halted", so a 100% rollout (fraction 1) is a full release: "completed"
 * with no fraction (GH #129). With no status given, a fraction below 1 means
 * "inProgress" and no fraction (or 0) means "completed".
 */
export function resolveReleaseRollout(
  userFraction?: number,
  status?: string,
): { status: Release["status"]; userFraction?: number } {
  // 0 has always meant "no staged rollout" for SDK callers; keep it that way.
  if (!userFraction) {
    return { status: (status || "completed") as Release["status"] };
  }
  if (!Number.isFinite(userFraction) || userFraction < 0 || userFraction > 1) {
    throw new GpcError(
      "Rollout percentage must be between 0 and 1 (e.g., 0.1 for 10%)",
      "RELEASE_INVALID_FRACTION",
      2,
      "Use a decimal value like 0.1 for 10%, 0.5 for 50%, or 1.0 for 100% (a full release).",
    );
  }
  if (userFraction === 1) {
    if (status && status !== "completed") {
      throw new GpcError(
        `A 100% rollout is a full release, so its status must be "completed" (got: ${status})`,
        "RELEASE_STATUS_CONFLICT",
        2,
        "Remove --status to release to all users, or set a rollout below 100%.",
      );
    }
    return { status: "completed" };
  }
  if (status && status !== "inProgress" && status !== "halted") {
    throw new GpcError(
      `A staged rollout needs status "inProgress" or "halted" (got: ${status})`,
      "RELEASE_STATUS_CONFLICT",
      2,
      "Remove --status for a staged rollout, or remove --rollout to release to all users.",
    );
  }
  return { status: (status || "inProgress") as Release["status"], userFraction };
}

export async function waitForBundleProcessing(
  client: PlayApiClient,
  packageName: string,
  editId: string,
  versionCode: number,
  backoff: number[] = BUNDLE_POLL_BACKOFF,
): Promise<void> {
  const start = Date.now();
  for (let i = 0; i < backoff.length; i++) {
    const bundles = await client.bundles.list(packageName, editId);
    if (bundles.some((b) => b.versionCode === versionCode)) return;
    const elapsed = Math.round((Date.now() - start) / 1000);
    console.error(
      `  Waiting for Google to finish processing bundle... (${elapsed}s, attempt ${i + 1}/${backoff.length})`,
    );
    await new Promise((r) => setTimeout(r, backoff[i]));
  }
  throw new GpcError(
    `Bundle versionCode ${versionCode} not ready after ${backoff.length} poll attempts (~${Math.round(backoff.reduce((a, b) => a + b, 0) / 1000)}s)`,
    "BUNDLE_PROCESSING_TIMEOUT",
    4,
    "The AAB is still being processed by Google. Retry the upload, or use --status draft and commit later.",
  );
}

const UPLOAD_NOT_COMPLETE_RE = /uploads? (?:is|are) not completed/i;
const UPLOAD_RETRY_BACKOFF = [15_000, 30_000, 45_000];

export async function retryOnUploadNotComplete<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < UPLOAD_RETRY_BACKOFF.length; i++) {
    try {
      return await fn();
    } catch (error) {
      const isUploadNotComplete =
        error instanceof PlayApiError && UPLOAD_NOT_COMPLETE_RE.test(error.message);
      if (!isUploadNotComplete || i === UPLOAD_RETRY_BACKOFF.length - 1) throw error;
      await new Promise((r) => setTimeout(r, UPLOAD_RETRY_BACKOFF[i]));
    }
  }
  return fn();
}

/**
 * Retry an edit-based operation once if it fails with 409 Conflict (stale edit).
 * Automatically discards the stale edit and creates a fresh one on retry.
 */
async function withRetryOnConflict<T>(
  client: PlayApiClient,
  packageName: string,
  operation: (edit: AppEdit) => Promise<T>,
): Promise<T> {
  const edit = await client.edits.insert(packageName);
  try {
    return await operation(edit);
  } catch (error) {
    const isConflict = error instanceof PlayApiError && error.statusCode === 409;
    if (!isConflict) {
      await client.edits.delete(packageName, edit.id).catch(() => {});
      throw error;
    }
    // Discard stale edit, retry with fresh one
    await client.edits.delete(packageName, edit.id).catch(() => {});
    const freshEdit = await client.edits.insert(packageName);
    try {
      return await operation(freshEdit);
    } catch (retryError) {
      await client.edits.delete(packageName, freshEdit.id).catch(() => {});
      throw retryError;
    }
  }
}

/** Warn if edit is within 5 minutes of expiry. */
let _consoleEditWarningShown = false;
function warnAboutConcurrentEdits(): void {
  if (_consoleEditWarningShown) return;
  _consoleEditWarningShown = true;
  process.emitWarning?.(
    "If the Play Console has pending changes, they may be discarded when this edit is committed. " +
      "Avoid making changes in the Play Console while CLI operations are in progress.",
    "ConcurrentEditWarning",
  );
}

function warnIfEditExpiring(edit: AppEdit): void {
  if (!edit.expiryTimeSeconds) return;
  const expiryMs = Number(edit.expiryTimeSeconds) * 1000;
  const remainingMs = expiryMs - Date.now();
  if (remainingMs < 5 * 60 * 1000 && remainingMs > 0) {
    const minutes = Math.round(remainingMs / 60_000);
    process.emitWarning?.(
      `Edit session expires in ~${minutes} minute${minutes !== 1 ? "s" : ""}. Long uploads may fail. Consider starting a fresh operation.`,
      "EditExpiryWarning",
    );
  }
}

/**
 * Run an edit-lifecycle operation with automatic retry on expired-edit errors.
 * If the API returns API_EDIT_EXPIRED (FAILED_PRECONDITION), the helper opens a
 * fresh edit and retries the operation exactly once.
 */
export async function withFreshEdit<T>(
  client: PlayApiClient,
  packageName: string,
  operation: (editId: string) => Promise<T>,
): Promise<T> {
  const edit = await client.edits.insert(packageName);
  try {
    return await operation(edit.id);
  } catch (error) {
    if (error instanceof PlayApiError && error.code === "API_EDIT_EXPIRED") {
      // Discard stale edit (best effort) and retry with a fresh one
      await client.edits.delete(packageName, edit.id).catch(() => {});
      const freshEdit = await client.edits.insert(packageName);
      try {
        return await operation(freshEdit.id);
      } catch (retryError) {
        await client.edits.delete(packageName, freshEdit.id).catch(() => {});
        throw retryError;
      }
    }
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export interface UploadResult {
  versionCode: number;
  track: string;
  status: string;
  validateOnly?: true;
  reviewPending?: boolean;
  reviewSkipped?: boolean;
  nextStep?: string;
}

export interface ReleaseStatusResult {
  track: string;
  status: string;
  versionCodes: string[];
  userFraction?: number;
  releaseNotes?: { language: string; text: string }[];
  reviewPending?: boolean;
  reviewSkipped?: boolean;
  nextStep?: string;
}

export interface DryRunUploadResult {
  dryRun: true;
  file: { path: string; valid: boolean; errors: string[]; warnings: string[] };
  track: string;
  currentReleases: { versionCodes: string[]; status: string; userFraction?: number }[];
  plannedRelease: { status: string; userFraction?: number };
  executed: string[];
  skipped: string[];
}

export async function uploadRelease(
  client: PlayApiClient,
  packageName: string,
  filePath: string,
  options: {
    track: string;
    status?: string;
    userFraction?: number;
    releaseNotes?: { language: string; text: string }[];
    releaseName?: string;
    mappingFile?: string;
    mappingFileType?: DeobfuscationFileType;
    dryRun?: boolean;
    validateOnly?: boolean;
    onProgress?: (uploaded: number, total: number) => void;
    onUploadProgress?: (event: UploadProgressEvent) => void;
    uploadOptions?: Pick<
      ResumableUploadOptions,
      "chunkSize" | "resumeSessionUri" | "maxResumeAttempts"
    >;
    deviceTierConfigId?: string;
    commitOptions?: EditCommitOptions;
    inAppUpdatePriority?: number;
    retainVersionCodes?: string[];
    notesDirVersioned?: string;
  },
): Promise<UploadResult | DryRunUploadResult> {
  const rollout = resolveReleaseRollout(options.userFraction, options.status);

  // Validate file before upload
  const validation = await validateUploadFile(filePath);

  if (options.dryRun) {
    // Fetch current track state without modifying anything
    let currentReleases: DryRunUploadResult["currentReleases"] = [];
    const edit = await client.edits.insert(packageName);
    try {
      const trackData = await client.tracks.get(packageName, edit.id, options.track);
      currentReleases = (trackData.releases || []).map((r) => ({
        versionCodes: r.versionCodes || [],
        status: r.status,
        ...(r.userFraction !== undefined && { userFraction: r.userFraction }),
      }));
    } catch {
      // Track may not exist yet — that's fine for dry-run
    } finally {
      await client.edits.delete(packageName, edit.id).catch(() => {});
    }

    return {
      dryRun: true,
      file: {
        path: filePath,
        valid: validation.valid,
        errors: validation.errors,
        warnings: validation.warnings,
      },
      track: options.track,
      currentReleases,
      plannedRelease: rollout,
      executed: [
        "Validated file",
        "Opened edit session (read-only)",
        "Fetched current track state",
        "Discarded edit",
      ],
      skipped: ["Upload bundle", "Assign to track", "Commit edit"],
    };
  }

  if (!validation.valid) {
    throw new GpcError(
      `File validation failed:\n${validation.errors.join("\n")}`,
      "RELEASE_INVALID_FILE",
      2,
      "Check that the file is a valid AAB or APK and is not corrupted.",
    );
  }

  // Get file size for progress reporting
  let fileSize = 0;
  try {
    const { size } = await stat(filePath);
    fileSize = size;
  } catch {
    /* ignore — file was validated above */
  }

  if (options.onProgress) options.onProgress(0, fileSize);

  const edit = await client.edits.insert(packageName);
  warnIfEditExpiring(edit);
  warnAboutConcurrentEdits();
  try {
    // Upload AAB or APK via the appropriate endpoint
    const isApk = extname(filePath).toLowerCase() === ".apk";
    const uploadOpts = {
      ...options.uploadOptions,
      onProgress: (event: UploadProgressEvent) => {
        if (options.onProgress) options.onProgress(event.bytesUploaded, event.totalBytes);
        if (options.onUploadProgress) options.onUploadProgress(event);
      },
    };
    const bundle = isApk
      ? await client.apks.upload(packageName, edit.id, filePath, uploadOpts)
      : await client.bundles.upload(
          packageName,
          edit.id,
          filePath,
          uploadOpts,
          options.deviceTierConfigId,
        );

    // Wait for server-side AAB processing before proceeding.
    // Google's API returns from bundles.upload before manifest extraction
    // and signature verification finish, causing edits.validate to fail
    // with "uploads are not completed yet" on large bundles (~65MB+).
    if (!isApk) {
      await waitForBundleProcessing(client, packageName, edit.id, bundle.versionCode);
    }

    // Upload mapping file if provided
    if (options.mappingFile) {
      await client.deobfuscation.upload(
        packageName,
        edit.id,
        bundle.versionCode,
        options.mappingFile,
        options.mappingFileType,
      );
    }

    // Resolve versioned release notes now that versionCode is known
    let releaseNotes = options.releaseNotes;
    if (!releaseNotes && options.notesDirVersioned) {
      releaseNotes = await readReleaseNotesForVersion(
        options.notesDirVersioned,
        bundle.versionCode,
      );
      if (releaseNotes.length === 0) releaseNotes = undefined;
    }

    // Create release and assign to track
    const uploadedCode = String(bundle.versionCode);
    const release: Release = {
      versionCodes: [
        ...(options.retainVersionCodes || []).filter((vc) => vc !== uploadedCode),
        uploadedCode,
      ],
      ...rollout,
      ...(releaseNotes && { releaseNotes }),
      ...(options.releaseName && { name: options.releaseName }),
      ...(options.inAppUpdatePriority !== undefined && {
        inAppUpdatePriority: options.inAppUpdatePriority,
      }),
    };

    await client.tracks.update(packageName, edit.id, options.track, release);

    if (!options.commitOptions?.changesNotSentForReview) {
      await retryOnUploadNotComplete(() => client.edits.validate(packageName, edit.id));
    }

    if (options.validateOnly) {
      await client.edits.delete(packageName, edit.id).catch(() => {});
      return {
        versionCode: bundle.versionCode,
        track: options.track,
        status: release.status,
        validateOnly: true,
      };
    }

    const commitResult = await retryOnUploadNotComplete(() =>
      commitWithRescue(client, packageName, edit.id, options.commitOptions),
    );

    const isInternal = options.track === "internal";
    if (isInternal) {
      console.error(
        "  Internal track: no Google review required. Testers will see this build immediately.",
      );
    }

    return {
      versionCode: bundle.versionCode,
      track: options.track,
      status: release.status,
      ...(isInternal && { reviewSkipped: true }),
      ...(commitResult.rescued &&
        !isInternal && {
          reviewPending: true,
          nextStep: REVIEW_PENDING_NEXT_STEP,
        }),
    };
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function getReleasesStatus(
  client: PlayApiClient,
  packageName: string,
  trackFilter?: string,
): Promise<ReleaseStatusResult[]> {
  const edit = await client.edits.insert(packageName);
  try {
    const tracks = trackFilter
      ? [await client.tracks.get(packageName, edit.id, trackFilter)]
      : await client.tracks.list(packageName, edit.id);

    await client.edits.delete(packageName, edit.id);

    const results: ReleaseStatusResult[] = [];
    for (const track of tracks) {
      for (const release of track.releases || []) {
        results.push({
          track: track.track,
          status: release.status,
          versionCodes: release.versionCodes || [],
          userFraction: release.userFraction,
          releaseNotes: release.releaseNotes,
        });
      }
    }
    return results;
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function promoteRelease(
  client: PlayApiClient,
  packageName: string,
  fromTrack: string,
  toTrack: string,
  options?: {
    status?: string;
    userFraction?: number;
    releaseNotes?: { language: string; text: string }[];
    commitOptions?: EditCommitOptions;
  },
): Promise<ReleaseStatusResult> {
  // Validate inputs before opening an edit
  const rollout = resolveReleaseRollout(options?.userFraction, options?.status);

  return withRetryOnConflict(client, packageName, async (edit) => {
    // Get current release from source track
    const sourceTrack = await client.tracks.get(packageName, edit.id, fromTrack);
    const currentRelease = sourceTrack.releases?.find(
      (r) => r.status === "completed" || r.status === "inProgress",
    );

    if (!currentRelease) {
      throw new GpcError(
        `No active release found on track "${fromTrack}"`,
        "RELEASE_NOT_FOUND",
        1,
        `Ensure there is a completed or in-progress release on the "${fromTrack}" track before promoting.`,
      );
    }

    const release: Release = {
      versionCodes: currentRelease.versionCodes,
      ...rollout,
      releaseNotes: options?.releaseNotes || currentRelease.releaseNotes || [],
      ...(currentRelease.inAppUpdatePriority !== undefined && {
        inAppUpdatePriority: currentRelease.inAppUpdatePriority,
      }),
      ...(currentRelease.name && { name: currentRelease.name }),
    };

    await client.tracks.update(packageName, edit.id, toTrack, release);
    const commitResult = await validateAndCommit(
      client,
      packageName,
      edit.id,
      options?.commitOptions,
    );

    return {
      track: toTrack,
      status: release.status,
      versionCodes: release.versionCodes,
      userFraction: release.userFraction,
      ...(commitResult.rescued && {
        reviewPending: true,
        nextStep: REVIEW_PENDING_NEXT_STEP,
      }),
    };
  });
}

export async function assignRelease(
  client: PlayApiClient,
  packageName: string,
  versionCode: number,
  options: {
    track: string;
    status?: string;
    userFraction?: number;
    releaseNotes?: { language: string; text: string }[];
    releaseName?: string;
    inAppUpdatePriority?: number;
    retainVersionCodes?: string[];
    dryRun?: boolean;
    commitOptions?: EditCommitOptions;
  },
): Promise<ReleaseStatusResult> {
  const rollout = resolveReleaseRollout(options.userFraction, options.status);

  const bundle = await findBundle(client, packageName, versionCode);
  if (!bundle) {
    throw new GpcError(
      `Version code ${versionCode} not found — the bundle must be uploaded before it can be assigned`,
      "BUNDLE_NOT_FOUND",
      4,
      "Upload the bundle first with 'gpc releases upload', or check the version code with 'gpc bundles list'.",
    );
  }

  const code = String(versionCode);
  const release: Release = {
    versionCodes: [...(options.retainVersionCodes || []).filter((vc) => vc !== code), code],
    ...rollout,
    ...(options.releaseNotes && { releaseNotes: options.releaseNotes }),
    ...(options.releaseName && { name: options.releaseName }),
    ...(options.inAppUpdatePriority !== undefined && {
      inAppUpdatePriority: options.inAppUpdatePriority,
    }),
  };

  if (options.dryRun) {
    return {
      track: options.track,
      status: release.status,
      versionCodes: release.versionCodes,
      userFraction: release.userFraction,
    };
  }

  const edit = await client.edits.insert(packageName);
  try {
    await client.tracks.update(packageName, edit.id, options.track, release);
    const commitResult = await validateAndCommit(
      client,
      packageName,
      edit.id,
      options.commitOptions,
    );

    return {
      track: options.track,
      status: release.status,
      versionCodes: release.versionCodes,
      userFraction: release.userFraction,
      ...(commitResult.rescued && {
        reviewPending: true,
        nextStep: REVIEW_PENDING_NEXT_STEP,
      }),
    };
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function updateRollout(
  client: PlayApiClient,
  packageName: string,
  track: string,
  action: "increase" | "halt" | "resume" | "complete",
  userFraction?: number,
  commitOptions?: EditCommitOptions,
): Promise<ReleaseStatusResult> {
  const edit = await client.edits.insert(packageName);
  try {
    const trackData = await client.tracks.get(packageName, edit.id, track);
    const currentRelease = trackData.releases?.find(
      (r) => r.status === "inProgress" || r.status === "halted",
    );

    if (!currentRelease) {
      throw new GpcError(
        `No active rollout found on track "${track}"`,
        "ROLLOUT_NOT_FOUND",
        1,
        `There is no in-progress or halted rollout on the "${track}" track. Start a staged rollout first with: gpc releases upload <file> --track ${track} --rollout 10`,
      );
    }

    let newStatus: string;
    let newFraction: number | undefined;

    switch (action) {
      case "increase":
        if (!userFraction)
          throw new GpcError(
            "--to <percentage> is required for rollout increase",
            "ROLLOUT_MISSING_FRACTION",
            2,
            "Specify the target rollout percentage with --to, e.g.: gpc releases rollout increase --to 50",
          );
        // A rollout to 100% is a completed release (Google rejects userFraction 1).
        ({ status: newStatus, userFraction: newFraction } = resolveReleaseRollout(userFraction));
        break;
      case "halt":
        newStatus = "halted";
        newFraction = currentRelease.userFraction;
        break;
      case "resume":
        newStatus = "inProgress";
        newFraction = currentRelease.userFraction;
        break;
      case "complete":
        newStatus = "completed";
        newFraction = undefined;
        break;
    }

    const release: Release = {
      versionCodes: currentRelease.versionCodes,
      status: newStatus as Release["status"],
      ...(newFraction !== undefined && { userFraction: newFraction }),
      releaseNotes: currentRelease.releaseNotes || [],
    };

    await client.tracks.update(packageName, edit.id, track, release);
    const commitResult = await validateAndCommit(client, packageName, edit.id, commitOptions);

    return {
      track,
      status: newStatus,
      versionCodes: release.versionCodes,
      userFraction: newFraction,
      ...(commitResult.rescued && {
        reviewPending: true,
        nextStep: REVIEW_PENDING_NEXT_STEP,
      }),
    };
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function listTracks(client: PlayApiClient, packageName: string): Promise<Track[]> {
  const edit = await client.edits.insert(packageName);
  try {
    const tracks = await client.tracks.list(packageName, edit.id);
    await client.edits.delete(packageName, edit.id);
    return tracks;
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function createTrack(
  client: PlayApiClient,
  packageName: string,
  trackName: string,
  commitOptions?: EditCommitOptions,
): Promise<Track> {
  if (!trackName || trackName.trim().length === 0) {
    throw new GpcError(
      "Track name must not be empty",
      "TRACK_INVALID_NAME",
      2,
      "Provide a valid custom track name, e.g.: gpc tracks create my-qa-track",
    );
  }

  const edit = await client.edits.insert(packageName);
  try {
    const track = await client.tracks.create(packageName, edit.id, trackName);
    await validateAndCommit(client, packageName, edit.id, commitOptions);
    return track;
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

/**
 * The releases-upload status/fraction rules applied to a `tracks update` JSON
 * file: a numeric string is read as a number (Google's JSON accepts both),
 * anything else non-numeric is refused, and errors speak in JSON fields since
 * the command has no --status or --rollout flag.
 */
function resolveTrackFileRollout(
  rawFraction: unknown,
  rawStatus: unknown,
): ReturnType<typeof resolveReleaseRollout> {
  const fraction =
    typeof rawFraction === "string" && rawFraction.trim() !== ""
      ? Number(rawFraction)
      : rawFraction;
  const status = typeof rawStatus === "string" ? rawStatus : undefined;
  // NaN (from "abc") is falsy and would otherwise read as "no fraction".
  if (fraction !== undefined && (typeof fraction !== "number" || Number.isNaN(fraction))) {
    throw new GpcError(
      `userFraction must be a number between 0 and 1 (got: ${JSON.stringify(rawFraction)})`,
      "RELEASE_INVALID_FRACTION",
      2,
      'Set "userFraction" to a decimal such as 0.1 for 10%, or remove it to release to all users.',
    );
  }
  try {
    return resolveReleaseRollout(fraction, status);
  } catch (error) {
    if (!(error instanceof GpcError)) throw error;
    const suggestion =
      error.code === "RELEASE_STATUS_CONFLICT"
        ? 'Use "status": "completed" (or omit "status") with "userFraction": 1, and "inProgress" or "halted" with a fraction below 1.'
        : 'Set "userFraction" to a decimal such as 0.1 for 10%, or remove it to release to all users.';
    throw new GpcError(error.message, error.code, error.exitCode, suggestion);
  }
}

export async function updateTrackConfig(
  client: PlayApiClient,
  packageName: string,
  trackName: string,
  config: Record<string, unknown>,
  commitOptions?: EditCommitOptions,
): Promise<Track> {
  if (!trackName || trackName.trim().length === 0) {
    throw new GpcError(
      "Track name must not be empty",
      "TRACK_INVALID_NAME",
      2,
      "Provide a valid track name.",
    );
  }

  // Support both flat config and nested track-shaped JSON (releases[0].*)
  const nested =
    Array.isArray(config["releases"]) && config["releases"].length > 0
      ? (config["releases"] as Record<string, unknown>[])[0]
      : undefined;
  const pick = (key: string) => nested?.[key] ?? config[key];

  const rawCodes = pick("versionCodes") as (string | number)[] | undefined;
  if (!rawCodes || rawCodes.length === 0) {
    throw new GpcError(
      "versionCodes must not be empty — refusing to update track with no versions",
      "TRACK_MISSING_VERSION_CODES",
      2,
      "Provide at least one versionCode in the config file.",
    );
  }
  const versionCodes = rawCodes.map(String);
  const rollout = resolveTrackFileRollout(pick("userFraction"), pick("status"));

  const edit = await client.edits.insert(packageName);
  try {
    const release: Release = { versionCodes, status: rollout.status };
    if (rollout.userFraction !== undefined) {
      release.userFraction = rollout.userFraction;
    }
    if (pick("releaseNotes")) {
      release.releaseNotes = pick("releaseNotes") as { language: string; text: string }[];
    }
    if (pick("name")) {
      release.name = pick("name") as string;
    }
    if (pick("inAppUpdatePriority") !== undefined) {
      release.inAppUpdatePriority = pick("inAppUpdatePriority") as number;
    }

    const track = await client.tracks.update(packageName, edit.id, trackName, release);
    await validateAndCommit(client, packageName, edit.id, commitOptions);
    return track;
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

/**
 * Fetch release notes from the latest active release on a given track.
 * Opens and discards an edit — read-only, no mutations.
 */
export async function fetchReleaseNotes(
  client: PlayApiClient,
  packageName: string,
  track: string,
): Promise<{ language: string; text: string }[]> {
  const edit = await client.edits.insert(packageName);
  try {
    const trackData = await client.tracks.get(packageName, edit.id, track);
    const release =
      trackData.releases?.find((r) => r.status === "completed" || r.status === "inProgress") ??
      trackData.releases?.[0];

    if (!release) {
      throw new GpcError(
        `No release found on track "${track}" to copy notes from`,
        "RELEASE_NOT_FOUND",
        1,
        `Ensure there is a release on the "${track}" track.`,
      );
    }

    return release.releaseNotes ?? [];
  } finally {
    await client.edits.delete(packageName, edit.id).catch(() => {});
  }
}

export interface ApplyReleaseNotesResult {
  track: string;
  versionCodes: string[];
  localeCount: number;
  releaseNotes: { language: string; text: string }[];
}

export async function applyReleaseNotes(
  client: PlayApiClient,
  packageName: string,
  track: string,
  releaseNotes: { language: string; text: string }[],
  commitOptions?: EditCommitOptions,
): Promise<ApplyReleaseNotesResult> {
  return withRetryOnConflict(client, packageName, async (edit) => {
    const trackData = await client.tracks.get(packageName, edit.id, track);
    const draft = trackData.releases?.find((r) => r.status === "draft");

    if (!draft) {
      throw new GpcError(
        `No draft release found on track "${track}"`,
        "RELEASE_NO_DRAFT",
        1,
        `Upload an AAB/APK first to create a draft, or check the --track value. Current track: "${track}".`,
      );
    }

    const patched: Release = {
      ...draft,
      releaseNotes,
    };

    await client.tracks.update(packageName, edit.id, track, patched);
    await validateAndCommit(client, packageName, edit.id, commitOptions);

    return {
      track,
      versionCodes: draft.versionCodes || [],
      localeCount: releaseNotes.length,
      releaseNotes,
    };
  });
}

export interface ReleaseDiff {
  field: string;
  track1Value: string;
  track2Value: string;
}

export async function diffReleases(
  client: PlayApiClient,
  packageName: string,
  fromTrack: string,
  toTrack: string,
): Promise<{ fromTrack: string; toTrack: string; diffs: ReleaseDiff[] }> {
  const edit = await client.edits.insert(packageName);
  try {
    const [fromData, toData] = await Promise.all([
      client.tracks.get(packageName, edit.id, fromTrack),
      client.tracks.get(packageName, edit.id, toTrack),
    ]);
    await client.edits.delete(packageName, edit.id);

    const fromRelease = fromData.releases?.[0];
    const toRelease = toData.releases?.[0];
    const diffs: ReleaseDiff[] = [];

    const fields = ["versionCodes", "status", "userFraction", "releaseNotes", "name"] as const;
    for (const field of fields) {
      const v1 = fromRelease ? JSON.stringify(fromRelease[field] ?? null) : "null";
      const v2 = toRelease ? JSON.stringify(toRelease[field] ?? null) : "null";
      if (v1 !== v2) {
        diffs.push({ field, track1Value: v1, track2Value: v2 });
      }
    }

    return { fromTrack, toTrack, diffs };
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}

export async function uploadExternallyHosted(
  client: PlayApiClient,
  packageName: string,
  data: ExternallyHostedApk,
  commitOptions?: EditCommitOptions,
): Promise<ExternallyHostedApkResponse> {
  if (!data.externallyHostedUrl) {
    throw new GpcError(
      "externallyHostedUrl is required",
      "EXTERNAL_APK_MISSING_URL",
      2,
      "Provide a valid URL for the externally hosted APK.",
    );
  }

  if (!data.packageName) {
    throw new GpcError(
      "packageName is required in externally hosted APK data",
      "EXTERNAL_APK_MISSING_PACKAGE",
      2,
      "Include the packageName field in the APK configuration.",
    );
  }

  const edit = await client.edits.insert(packageName);
  try {
    const result = await client.apks.addExternallyHosted(packageName, edit.id, data);
    await validateAndCommit(client, packageName, edit.id, commitOptions);
    return result;
  } catch (error) {
    await client.edits.delete(packageName, edit.id).catch(() => {});
    throw error;
  }
}
