import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  lstatSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  GPC_SKILLS_PIN,
  GPC_SKILLS_REPO,
  checkoutSkills,
  copySkills,
  resolveSkillsSource,
  skillTargets,
  type GitRunner,
} from "../src/skills-installer.js";

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf-8" }).trim();
}

function skillMd(name: string, version: string): string {
  return `---\nname: ${name}\ndescription: "${name} skill"\nmetadata:\n  version: ${version}\n---\nBody\n`;
}

let root: string;
let fixtureRepo: string;
let fixtureSha: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "gpc-skills-test-"));
  fixtureRepo = join(root, "fixture");
  mkdirSync(fixtureRepo);
  git(fixtureRepo, "init", "-q");
  for (const [name, version] of [
    ["gpc-setup", "1.2.0"],
    ["gpc-release-flow", "2.0.1"],
  ] as const) {
    mkdirSync(join(fixtureRepo, name, "references"), { recursive: true });
    writeFileSync(join(fixtureRepo, name, "SKILL.md"), skillMd(name, version));
    writeFileSync(join(fixtureRepo, name, "references", "notes.md"), `${name} notes\n`);
  }
  // A symlink inside a skill must never be copied out of the checkout.
  symlinkSync("/etc/hosts", join(fixtureRepo, "gpc-setup", "references", "escape.md"));
  // Not skills: a gpc-* folder without SKILL.md, a non-gpc folder, a symlinked gpc-* folder.
  mkdirSync(join(fixtureRepo, "gpc-empty"));
  writeFileSync(join(fixtureRepo, "gpc-empty", "README.md"), "nothing\n");
  mkdirSync(join(fixtureRepo, "shared"));
  writeFileSync(join(fixtureRepo, "shared", "SKILL.md"), skillMd("shared", "0.0.1"));
  symlinkSync("gpc-setup", join(fixtureRepo, "gpc-alias"));
  git(fixtureRepo, "add", "-A");
  git(
    fixtureRepo,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@example.com",
    "commit",
    "-q",
    "-m",
    "fixture",
  );
  fixtureSha = git(fixtureRepo, "rev-parse", "HEAD");
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

function localSource(ref = fixtureSha) {
  return { repo: "example/skills", ref, url: fixtureRepo, version: null };
}

describe("resolveSkillsSource", () => {
  it("uses the built-in pin for the default repo", () => {
    const source = resolveSkillsSource({});
    expect(source).toEqual({
      repo: GPC_SKILLS_REPO,
      ref: GPC_SKILLS_PIN.ref,
      url: `https://github.com/${GPC_SKILLS_REPO}.git`,
      version: GPC_SKILLS_PIN.version,
    });
    expect(GPC_SKILLS_PIN.ref).toMatch(/^[0-9a-f]{40}$/);
  });

  it("accepts an explicit full sha for the default repo", () => {
    const ref = "b".repeat(40);
    expect(resolveSkillsSource({ ref })).toMatchObject({ ref, version: null });
  });

  it("requires --ref for a custom repo", () => {
    expect(() => resolveSkillsSource({ repo: "someone/skills" })).toThrow(
      expect.objectContaining({ code: "SKILLS_REF_REQUIRED", exitCode: 2 }),
    );
  });

  it("treats the default repo passed explicitly as the default", () => {
    expect(resolveSkillsSource({ repo: GPC_SKILLS_REPO }).version).toBe(GPC_SKILLS_PIN.version);
  });

  it.each(["main", "v1.37.1", "a48d218", "A".repeat(40), `${"a".repeat(40)} `])(
    "rejects ref %j that is not a full lowercase sha",
    (ref) => {
      expect(() => resolveSkillsSource({ repo: "someone/skills", ref })).toThrow(
        expect.objectContaining({ code: "SKILLS_REF_INVALID", exitCode: 2 }),
      );
    },
  );

  it.each([
    "https://evil.example/x.git",
    "ext::sh -c touch% /tmp/pwned",
    "../skills",
    "owner/name/extra",
    "-owner/name",
    "owner",
    "file:///tmp/x",
  ])("rejects repo %j that is not owner/name", (repo) => {
    expect(() => resolveSkillsSource({ repo, ref: "a".repeat(40) })).toThrow(
      expect.objectContaining({ code: "SKILLS_REPO_INVALID", exitCode: 2 }),
    );
  });
});

describe("checkoutSkills", () => {
  it("checks out the pinned commit and lists only real gpc-* skills", () => {
    const checkout = checkoutSkills(localSource());
    try {
      expect(checkout.ref).toBe(fixtureSha);
      expect(git(checkout.dir, "rev-parse", "HEAD")).toBe(fixtureSha);
      expect(checkout.skills).toEqual([
        { name: "gpc-release-flow", version: "2.0.1" },
        { name: "gpc-setup", version: "1.2.0" },
      ]);
    } finally {
      checkout.cleanup();
    }
    expect(existsSync(checkout.dir)).toBe(false);
  });

  it("fails with SKILLS_COMMIT_NOT_FOUND (usage) and removes its temp dir when the commit is missing", () => {
    let workDir = "";
    const recording: GitRunner = (args, cwd) => {
      workDir = cwd;
      return execFileSync("git", args, { cwd, encoding: "utf-8", stdio: "pipe" }).toString();
    };
    expect(() => checkoutSkills(localSource("c".repeat(40)), recording)).toThrow(
      expect.objectContaining({ code: "SKILLS_COMMIT_NOT_FOUND", exitCode: 2 }),
    );
    expect(workDir).not.toBe("");
    expect(existsSync(workDir)).toBe(false);
  });

  it("refuses a checkout whose HEAD is not the pin", () => {
    const real: GitRunner = (args, cwd) =>
      execFileSync("git", args, { cwd, encoding: "utf-8" }).toString();
    const lying: GitRunner = (args, cwd) =>
      args[0] === "rev-parse" ? `${"d".repeat(40)}\n` : real(args, cwd);
    expect(() => checkoutSkills(localSource(), lying)).toThrow(
      expect.objectContaining({ code: "SKILLS_PIN_MISMATCH", exitCode: 1 }),
    );
  });

  it("reports any other fetch failure as SKILLS_FETCH_FAILED (network)", () => {
    const offline: GitRunner = (args, cwd) => {
      if (args[0] === "fetch") {
        throw Object.assign(new Error("git fetch failed"), {
          stderr:
            "fatal: unable to access 'https://github.com/x/y.git/': Could not resolve host: github.com",
        });
      }
      return execFileSync("git", args, { cwd, encoding: "utf-8" }).toString();
    };
    expect(() => checkoutSkills(localSource(), offline)).toThrow(
      expect.objectContaining({ code: "SKILLS_FETCH_FAILED", exitCode: 5 }),
    );
  });

  it("says git is missing when it cannot run", () => {
    const missing: GitRunner = () => {
      throw Object.assign(new Error("spawn git ENOENT"), { code: "ENOENT" });
    };
    expect(() => checkoutSkills(localSource(), missing)).toThrow(
      expect.objectContaining({ code: "GIT_NOT_FOUND", exitCode: 1 }),
    );
  });
});

describe("copySkills", () => {
  it("copies skills into every target, replacing stale content and nothing else", () => {
    const checkout = checkoutSkills(localSource());
    const work = mkdtempSync(join(root, "copy-"));
    const a = join(work, ".agents/skills");
    const c = join(work, ".claude/skills");
    mkdirSync(join(a, "gpc-setup"), { recursive: true });
    writeFileSync(join(a, "gpc-setup", "stale.md"), "old\n");
    mkdirSync(join(a, "other-skill"), { recursive: true });
    writeFileSync(join(a, "other-skill", "SKILL.md"), "keep\n");
    try {
      const result = copySkills(checkout, undefined, [a, c]);
      expect(result.installed).toEqual(["gpc-release-flow", "gpc-setup"]);
      expect(result.targets).toEqual([a, c]);
      for (const t of [a, c]) {
        expect(readFileSync(join(t, "gpc-setup", "SKILL.md"), "utf-8")).toContain("version: 1.2.0");
        expect(readFileSync(join(t, "gpc-setup", "references", "notes.md"), "utf-8")).toBe(
          "gpc-setup notes\n",
        );
        expect(existsSync(join(t, "gpc-setup", "references", "escape.md"))).toBe(false);
        expect(existsSync(join(t, "gpc-empty"))).toBe(false);
        expect(existsSync(join(t, ".git"))).toBe(false);
      }
      expect(existsSync(join(a, "gpc-setup", "stale.md"))).toBe(false);
      expect(readFileSync(join(a, "other-skill", "SKILL.md"), "utf-8")).toBe("keep\n");
    } finally {
      checkout.cleanup();
    }
  });

  it("installs only the named skills", () => {
    const checkout = checkoutSkills(localSource());
    const target = join(mkdtempSync(join(root, "only-")), "skills");
    try {
      expect(copySkills(checkout, ["gpc-setup"], [target]).installed).toEqual(["gpc-setup"]);
      expect(readdirSync(target)).toEqual(["gpc-setup"]);
    } finally {
      checkout.cleanup();
    }
  });

  it("rejects an unknown skill name before writing anything", () => {
    const checkout = checkoutSkills(localSource());
    const target = join(mkdtempSync(join(root, "unknown-")), "skills");
    try {
      expect(() => copySkills(checkout, ["gpc-setup", "gpc-nope"], [target])).toThrow(
        expect.objectContaining({ code: "SKILL_NOT_FOUND", exitCode: 2 }),
      );
      expect(existsSync(target)).toBe(false);
    } finally {
      checkout.cleanup();
    }
  });

  it("keeps a symlinked skill folder and writes a symlinked target dir once", () => {
    const checkout = checkoutSkills(localSource());
    const work = mkdtempSync(join(root, "links-"));
    const a = join(work, ".agents/skills");
    const c = join(work, ".claude/skills");
    mkdirSync(a, { recursive: true });
    mkdirSync(join(work, ".claude"));
    symlinkSync(a, c); // whole .claude/skills points at .agents/skills
    const d = join(work, "third");
    mkdirSync(d);
    symlinkSync(join(a, "gpc-setup"), join(d, "gpc-setup")); // per-skill link
    try {
      const result = copySkills(checkout, undefined, [a, c, d]);
      expect(result.targets).toEqual([a, d]);
      expect(result.keptLinks).toEqual([join(d, "gpc-setup")]);
      expect(lstatSync(join(d, "gpc-setup")).isSymbolicLink()).toBe(true);
      expect(existsSync(join(d, "gpc-release-flow", "SKILL.md"))).toBe(true);
    } finally {
      checkout.cleanup();
    }
  });

  it("replaces a broken skill link with a real copy instead of reporting it installed", () => {
    const checkout = checkoutSkills(localSource());
    const target = join(mkdtempSync(join(root, "broken-")), "skills");
    mkdirSync(target, { recursive: true });
    symlinkSync(join(target, "gone"), join(target, "gpc-setup"));
    try {
      const result = copySkills(checkout, ["gpc-setup"], [target]);
      expect(result.keptLinks).toEqual([]);
      expect(lstatSync(join(target, "gpc-setup")).isSymbolicLink()).toBe(false);
      expect(existsSync(join(target, "gpc-setup", "SKILL.md"))).toBe(true);
    } finally {
      checkout.cleanup();
    }
  });
});

describe("skillTargets", () => {
  it("targets the project folders by default and the home folders with --global", () => {
    expect(skillTargets({ global: false, cwd: "/p", home: "/h" })).toEqual([
      "/p/.agents/skills",
      "/p/.claude/skills",
    ]);
    expect(skillTargets({ global: true, cwd: "/p", home: "/h" })).toEqual([
      "/h/.agents/skills",
      "/h/.claude/skills",
    ]);
  });
});
