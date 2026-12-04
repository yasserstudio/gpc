import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// GH #129: `gpc publish --rollout 100` failed because Google accepts a staged
// rollout fraction only below 1 and only with status inProgress/halted.
// Drives the REAL createProgram() and the real core release functions; only
// the Google API client is faked.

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

const tracksUpdate = vi.fn().mockResolvedValue({});
const bundlesUpload = vi.fn().mockResolvedValue({ versionCode: 42 });
const fakeClient = {
  edits: {
    insert: vi.fn().mockResolvedValue({ id: "edit-1" }),
    validate: vi.fn().mockResolvedValue({}),
    commit: vi.fn().mockResolvedValue({ id: "edit-1" }),
    delete: vi.fn().mockResolvedValue(undefined),
  },
  bundles: {
    upload: bundlesUpload,
    list: vi.fn().mockResolvedValue([{ versionCode: 42 }]),
  },
  tracks: {
    update: tracksUpdate,
    get: vi.fn().mockResolvedValue({ track: "production", releases: [] }),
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

describe("gpc publish --rollout 100 (GH #129)", () => {
  let dir: string;
  let aab: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    dir = await mkdtemp(join(tmpdir(), "gpc-publish-"));
    aab = join(dir, "app.aab");
    await writeFile(aab, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  it("sends a completed release with no userFraction", async () => {
    await runCli("publish", aab, "--track", "production", "--rollout", "100", "--output", "json");

    expect(tracksUpdate).toHaveBeenCalledTimes(1);
    const release = tracksUpdate.mock.calls[0]![3] as Record<string, unknown>;
    expect(release["status"]).toBe("completed");
    expect(release).not.toHaveProperty("userFraction");
  });

  it("still sends a staged rollout below 100", async () => {
    await runCli("publish", aab, "--track", "production", "--rollout", "20", "--output", "json");

    const release = tracksUpdate.mock.calls[0]![3] as Record<string, unknown>;
    expect(release["status"]).toBe("inProgress");
    expect(release["userFraction"]).toBe(0.2);
  });
});

describe("gpc releases rollout and status (GH #129)", () => {
  let dir: string;
  let aab: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    dir = await mkdtemp(join(tmpdir(), "gpc-releases-"));
    aab = join(dir, "app.aab");
    await writeFile(aab, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  it("upload --rollout 10 without --status sends inProgress (was completed + fraction, a 400)", async () => {
    await runCli("releases", "upload", aab, "--track", "production", "--rollout", "10");

    const release = tracksUpdate.mock.calls[0]![3] as Record<string, unknown>;
    expect(release["status"]).toBe("inProgress");
    expect(release["userFraction"]).toBe(0.1);
  });

  it("upload without --rollout still sends a completed release", async () => {
    await runCli("releases", "upload", aab, "--track", "production");

    const release = tracksUpdate.mock.calls[0]![3] as Record<string, unknown>;
    expect(release["status"]).toBe("completed");
    expect(release).not.toHaveProperty("userFraction");
  });

  it("upload --rollout 100 sends a completed release", async () => {
    await runCli("releases", "upload", aab, "--track", "production", "--rollout", "100");

    const release = tracksUpdate.mock.calls[0]![3] as Record<string, unknown>;
    expect(release["status"]).toBe("completed");
    expect(release).not.toHaveProperty("userFraction");
  });

  it("assign --dry-run rejects a status conflict before printing a plan", async () => {
    await expect(
      runCli(
        "releases",
        "assign",
        "42",
        "--track",
        "production",
        "--rollout",
        "100",
        "--status",
        "inProgress",
        "--dry-run",
      ),
    ).rejects.toMatchObject({ code: "RELEASE_STATUS_CONFLICT", exitCode: 2 });
    expect(console.log).not.toHaveBeenCalled();
  });

  it("promote --dry-run rejects a staged rollout marked completed", async () => {
    await expect(
      runCli(
        "releases",
        "promote",
        "--from",
        "beta",
        "--to",
        "production",
        "--rollout",
        "10",
        "--status",
        "completed",
        "--dry-run",
      ),
    ).rejects.toMatchObject({ code: "RELEASE_STATUS_CONFLICT", exitCode: 2 });
  });
});
