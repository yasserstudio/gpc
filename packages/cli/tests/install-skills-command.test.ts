import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

let root: string;
let fixtureRepo: string;
let fixtureSha: string;

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf-8" }).trim();
}

// Redirect only the fetch URL to a local fixture repo: real git, real copy.
vi.mock("../src/skills-installer.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/skills-installer.js")>();
  return {
    ...actual,
    checkoutSkills: vi.fn((source: Parameters<typeof actual.checkoutSkills>[0]) =>
      actual.checkoutSkills({ ...source, url: fixtureRepo, ref: fixtureSha }),
    ),
  };
});

// The real promptConfirm reads one line through readline; answer it from here.
const promptConfirm = vi.fn<(question: string) => Promise<boolean>>();
vi.mock("node:readline", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:readline")>();
  return {
    ...actual,
    createInterface: () => ({
      question: (q: string, cb: (answer: string) => void) => {
        void promptConfirm(q).then((yes) => cb(yes ? "y" : "n"));
      },
      close: () => {},
    }),
  };
});

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "gpc-install-skills-cmd-"));
  fixtureRepo = join(root, "fixture");
  mkdirSync(fixtureRepo);
  git(fixtureRepo, "init", "-q");
  for (const name of ["gpc-setup", "gpc-train"]) {
    mkdirSync(join(fixtureRepo, name));
    writeFileSync(
      join(fixtureRepo, name, "SKILL.md"),
      `---\nname: ${name}\nmetadata:\n  version: 1.0.0\n---\n`,
    );
  }
  git(fixtureRepo, "add", "-A");
  git(fixtureRepo, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "f");
  fixtureSha = git(fixtureRepo, "rev-parse", "HEAD");
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

let project: string;
let logs: string[];
const origTTY = process.stdin.isTTY;
const origCI = process.env["CI"];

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

describe("gpc install-skills", () => {
  beforeEach(() => {
    project = mkdtempSync(join(root, "project-"));
    vi.spyOn(process, "cwd").mockReturnValue(project);
    logs = [];
    vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => {
      logs.push(a.join(" "));
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.stdin.isTTY = true;
    delete process.env["CI"];
    delete process.env["GPC_NO_INTERACTIVE"];
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    promptConfirm.mockReset();
    process.stdin.isTTY = origTTY;
    if (origCI === undefined) delete process.env["CI"];
    else process.env["CI"] = origCI;
    process.exitCode = 0;
  });

  it("asks before installing, then writes both project folders and prints the commit", async () => {
    promptConfirm.mockResolvedValue(true);
    await runCli("install-skills");
    expect(promptConfirm).toHaveBeenCalledWith(
      expect.stringContaining("Install all skills from yasserstudio/gpc-skills@"),
    );
    for (const dir of [".agents/skills", ".claude/skills"]) {
      expect(readdirSync(join(project, dir)).sort()).toEqual(["gpc-setup", "gpc-train"]);
    }
    expect(logs.join("\n")).toContain(`Commit: ${fixtureSha}`);
  });

  it("writes nothing when the prompt is declined", async () => {
    promptConfirm.mockResolvedValue(false);
    const { checkoutSkills } = await import("../src/skills-installer.js");
    await expect(runCli("install-skills")).rejects.toMatchObject({ code: "USER_ABORTED" });
    expect(checkoutSkills).not.toHaveBeenCalled(); // nothing fetched, no temp dir
    expect(existsSync(join(project, ".agents"))).toBe(false);
  });

  it("-y after the subcommand skips the prompt (root -y wins in Commander)", async () => {
    await runCli("install-skills", "-y", "--skill", "gpc-train");
    expect(promptConfirm).not.toHaveBeenCalled();
    expect(readdirSync(join(project, ".agents/skills"))).toEqual(["gpc-train"]);
  });

  it("--all skips the prompt", async () => {
    await runCli("install-skills", "--all");
    expect(promptConfirm).not.toHaveBeenCalled();
    expect(readdirSync(join(project, ".claude/skills")).sort()).toEqual(["gpc-setup", "gpc-train"]);
  });

  it("--json returns the pinned install result without the banner", async () => {
    await runCli("--output", "json", "install-skills", "--yes");
    expect(logs).toHaveLength(1);
    expect(JSON.parse(logs[0]!)).toEqual({
      repo: "yasserstudio/gpc-skills",
      ref: fixtureSha,
      version: expect.stringMatching(/^v\d+\.\d+\.\d+$/),
      installed: ["gpc-setup", "gpc-train"],
      targets: [join(project, ".agents/skills"), join(project, ".claude/skills")],
      keptLinks: [],
    });
  });

  it("--list prints the skills and installs nothing", async () => {
    await runCli("install-skills", "--list");
    expect(logs.join("\n")).toMatch(/gpc-setup\s+1\.0\.0/);
    expect(existsSync(join(project, ".agents"))).toBe(false);
  });

  it("--dry-run shows the plan and fetches or writes nothing", async () => {
    const { checkoutSkills } = await import("../src/skills-installer.js");
    await runCli("--dry-run", "--output", "json", "install-skills", "--skill", "gpc-setup");
    expect(promptConfirm).not.toHaveBeenCalled();
    expect(checkoutSkills).not.toHaveBeenCalled();
    expect(existsSync(join(project, ".agents"))).toBe(false);
    expect(JSON.parse(logs[0]!)).toMatchObject({
      dryRun: true,
      repo: "yasserstudio/gpc-skills",
      skills: ["gpc-setup"],
      targets: [join(project, ".agents/skills"), join(project, ".claude/skills")],
    });
  });

  it("a custom --repo without --ref is a usage error before any fetch", async () => {
    const { checkoutSkills } = await import("../src/skills-installer.js");
    await expect(runCli("install-skills", "--repo", "someone/skills")).rejects.toMatchObject({
      code: "SKILLS_REF_REQUIRED",
      exitCode: 2,
    });
    expect(checkoutSkills).not.toHaveBeenCalled();
  });
});
