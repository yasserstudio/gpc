import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// GH #123: `gpc publish --copy-notes-from <track>` reuses the release notes of
// the latest release on another track, in every language, like
// `releases upload --copy-notes-from`. Drives the REAL createProgram() and the
// real core functions; only the Google API client is faked.

vi.mock("@gpc-cli/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@gpc-cli/config")>();
  return {
    ...actual,
    loadConfig: vi.fn().mockResolvedValue({ app: "com.example.app" }),
    getCacheDir: () => "/tmp/gpc-test-cache",
  };
});

vi.mock("@gpc-cli/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@gpc-cli/auth")>();
  return { ...actual, resolveAuth: vi.fn().mockResolvedValue({}) };
});

const BETA_NOTES = [
  { language: "en-US", text: "Faster sync and bug fixes." },
  { language: "fr-FR", text: "Synchronisation plus rapide et corrections." },
];

const tracksUpdate = vi.fn().mockResolvedValue({});
const tracksGet = vi.fn();
const fakeClient = {
  edits: {
    insert: vi.fn().mockResolvedValue({ id: "edit-1" }),
    validate: vi.fn().mockResolvedValue({}),
    commit: vi.fn().mockResolvedValue({ id: "edit-1" }),
    delete: vi.fn().mockResolvedValue(undefined),
  },
  bundles: {
    upload: vi.fn().mockResolvedValue({ versionCode: 42 }),
    list: vi.fn().mockResolvedValue([{ versionCode: 42 }]),
  },
  tracks: {
    update: tracksUpdate,
    get: tracksGet,
    list: vi.fn().mockResolvedValue([]),
  },
};

vi.mock("@gpc-cli/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@gpc-cli/api")>();
  return { ...actual, createApiClient: vi.fn(() => fakeClient) };
});

async function runCli(...args: string[]): Promise<void> {
  const argv = ["node", "gpc", ...args];
  const origArgv = process.argv;
  process.argv = argv;
  try {
    const { createProgram } = await import("../src/program.js");
    const program = await createProgram();
    await program.parseAsync(argv);
  } finally {
    process.argv = origArgv;
  }
}

function betaTrack(releaseNotes: { language: string; text: string }[]) {
  return {
    track: "beta",
    releases: [{ status: "completed", versionCodes: ["41"], releaseNotes }],
  };
}

describe("gpc publish --copy-notes-from (GH #123)", () => {
  let dir: string;
  let aab: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.exitCode = undefined;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    tracksGet.mockImplementation(async (_pkg: string, _edit: string, track: string) =>
      track === "beta" ? betaTrack(BETA_NOTES) : { track, releases: [] },
    );
    dir = await mkdtemp(join(tmpdir(), "gpc-publish-notes-"));
    aab = join(dir, "app.aab");
    await writeFile(aab, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    await rm(dir, { recursive: true, force: true });
  });

  it("attaches the source track's notes in every language to the new release", async () => {
    await runCli(
      "publish",
      aab,
      "--track",
      "production",
      "--copy-notes-from",
      "beta",
      "--output",
      "json",
    );

    expect(tracksGet).toHaveBeenCalledWith("com.example.app", "edit-1", "beta");
    expect(tracksUpdate).toHaveBeenCalledTimes(1);
    const [, , track, release] = tracksUpdate.mock.calls[0]! as [
      string,
      string,
      string,
      Record<string, unknown>,
    ];
    expect(track).toBe("production");
    expect(release["releaseNotes"]).toEqual(BETA_NOTES);
  });

  it.each([["--notes", "Hello"], ["--notes-dir", "notes"], ["--notes-from-git"]])(
    "cannot be combined with %s (exit 2, no API call)",
    async (...other) => {
      await expect(
        runCli("publish", aab, "--copy-notes-from", "beta", ...other),
      ).rejects.toMatchObject({ code: "PUBLISH_USAGE_ERROR", exitCode: 2 });
      expect(fakeClient.edits.insert).not.toHaveBeenCalled();
    },
  );

  it("fails with RELEASE_NOT_FOUND when the source track has no release, before uploading", async () => {
    await expect(
      runCli("publish", aab, "--track", "production", "--copy-notes-from", "alpha"),
    ).rejects.toMatchObject({ code: "RELEASE_NOT_FOUND" });
    expect(fakeClient.bundles.upload).not.toHaveBeenCalled();
    expect(tracksUpdate).not.toHaveBeenCalled();
  });

  it("validates the copied notes: notes over 500 characters get Google's length warning", async () => {
    tracksGet.mockResolvedValue(betaTrack([{ language: "en-US", text: "x".repeat(501) }]));

    await runCli("publish", aab, "--track", "production", "--copy-notes-from", "beta");

    const out = vi.mocked(console.log).mock.calls.flat().join("\n");
    expect(out).toContain('Release notes for "en-US" are 501 chars (max 500)');
  });
});
