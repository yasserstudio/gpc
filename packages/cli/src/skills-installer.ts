import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const GPC_SKILLS_REPO = "yasserstudio/gpc-skills";

/**
 * The reviewed gpc-skills commit `gpc install-skills` installs by default.
 * Move it with every gpc-skills release (full sha, never a branch or tag).
 */
export const GPC_SKILLS_PIN = {
  ref: "1624656921ddf60ee3e9bb2882fd30d353bdb2b5",
  version: "v1.38.0",
} as const;

const FULL_SHA = /^[0-9a-f]{40}$/;
const OWNER_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9._-]+$/;
const SKILL_DIR = /^gpc-[a-z0-9-]+$/;

export interface SkillsSource {
  repo: string;
  ref: string;
  url: string;
  /** gpc-skills release tag of the built-in pin, null for any other ref. */
  version: string | null;
}

export interface SkillEntry {
  name: string;
  version: string;
}

export interface SkillsCheckout {
  dir: string;
  ref: string;
  skills: SkillEntry[];
  cleanup(): void;
}

export interface CopyResult {
  installed: string[];
  /** Target folders written, after dropping ones that resolve to an earlier target. */
  targets: string[];
  /** Existing per-skill symlinks left in place rather than replaced by a copy. */
  keptLinks: string[];
}

export type GitRunner = (args: string[], cwd: string) => string;

function fail(code: string, message: string, exitCode: number, suggestion: string): never {
  throw Object.assign(new Error(message), { code, exitCode, suggestion });
}

export function resolveSkillsSource(opts: { repo?: string; ref?: string }): SkillsSource {
  const repo = opts.repo || GPC_SKILLS_REPO;
  if (!OWNER_NAME.test(repo) || repo.includes("..")) {
    fail(
      "SKILLS_REPO_INVALID",
      `Invalid skills repository: ${repo}`,
      2,
      "Pass a GitHub repository as owner/name, for example yasserstudio/gpc-skills.",
    );
  }
  const isDefault = repo === GPC_SKILLS_REPO;
  if (opts.ref === undefined && !isDefault) {
    fail(
      "SKILLS_REF_REQUIRED",
      `A custom skills repository needs --ref: ${repo}`,
      2,
      "Pass --ref <full commit sha> that you have reviewed, so the install is pinned.",
    );
  }
  const ref = opts.ref ?? GPC_SKILLS_PIN.ref;
  if (!FULL_SHA.test(ref)) {
    fail(
      "SKILLS_REF_INVALID",
      `--ref must be a full 40-character commit sha, got: ${ref}`,
      2,
      "Branches and tags can move. Copy the full sha from `git log` or the GitHub commit page.",
    );
  }
  return {
    repo,
    ref,
    url: `https://github.com/${repo}.git`,
    version: opts.ref === undefined ? GPC_SKILLS_PIN.version : null,
  };
}

const GIT_ENV_KEYS = new Set([
  "PATH",
  "HOME",
  "USER",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "HTTPS_PROXY",
  "HTTP_PROXY",
  "NO_PROXY",
  "https_proxy",
  "http_proxy",
  "no_proxy",
  "SSL_CERT_FILE",
  "SSL_CERT_DIR",
  "GIT_SSL_CAINFO",
]);

export const runGit: GitRunner = (args, cwd) => {
  const env: Record<string, string> = { GIT_TERMINAL_PROMPT: "0" };
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && GIT_ENV_KEYS.has(k)) env[k] = v;
  }
  return execFileSync("git", args, {
    cwd,
    env,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
};

function readVersion(skillFile: string): string {
  const match = readFileSync(skillFile, "utf-8").match(/^\s*version:\s*(.+)/m);
  return match?.[1]?.trim().replace(/^['"]|['"]$/g, "") ?? "unknown";
}

function listSkills(dir: string): SkillEntry[] {
  const skills: SkillEntry[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (!SKILL_DIR.test(name)) continue;
    const path = join(dir, name);
    if (!lstatSync(path).isDirectory()) continue; // symlinks report as links here
    const skillFile = join(path, "SKILL.md");
    if (!existsSync(skillFile) || !lstatSync(skillFile).isFile()) continue;
    skills.push({ name, version: readVersion(skillFile) });
  }
  return skills;
}

/**
 * Fetch exactly `source.ref` into a temp dir, prove HEAD is that commit,
 * and list its skills. The caller must call `cleanup()`.
 */
export function checkoutSkills(source: SkillsSource, git: GitRunner = runGit): SkillsCheckout {
  const dir = mkdtempSync(join(tmpdir(), "gpc-skills-"));
  const cleanup = () => rmSync(dir, { recursive: true, force: true });
  try {
    try {
      git(["init", "-q"], dir);
      git(["fetch", "-q", "--depth", "1", "--no-tags", source.url, source.ref], dir);
      git(["-c", "advice.detachedHead=false", "checkout", "-q", "FETCH_HEAD"], dir);
    } catch (err) {
      if ((err as { code?: string }).code === "ENOENT") {
        fail(
          "GIT_NOT_FOUND",
          "git is not installed or not on PATH.",
          1,
          "Install git (https://git-scm.com/downloads) and run gpc install-skills again.",
        );
      }
      const stderr = String((err as { stderr?: unknown }).stderr ?? "").trim();
      if (
        /not our ref|couldn't find remote ref|repository .* not found|does not appear to be a git repository/i.test(
          stderr,
        )
      ) {
        fail(
          "SKILLS_COMMIT_NOT_FOUND",
          `Commit ${source.ref} was not found in ${source.repo} (no such repository or commit).\n${stderr}`,
          2,
          "Check --repo and --ref. The commit must be pushed to that repository.",
        );
      }
      fail(
        "SKILLS_FETCH_FAILED",
        `Could not fetch ${source.repo} at ${source.ref}.${stderr ? `\n${stderr}` : ""}`,
        5,
        "Check your internet access, and that the commit exists in that repository.",
      );
    }
    const head = git(["rev-parse", "HEAD"], dir).trim();
    if (head !== source.ref) {
      fail(
        "SKILLS_PIN_MISMATCH",
        `Checked out ${head}, expected ${source.ref}. Nothing was installed.`,
        1,
        "Run again; if it repeats, report it at https://github.com/yasserstudio/gpc/issues.",
      );
    }
    return { dir, ref: head, skills: listSkills(dir), cleanup };
  } catch (err) {
    cleanup();
    throw err;
  }
}

function resolvedOrSelf(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

export function copySkills(
  checkout: SkillsCheckout,
  names: string[] | undefined,
  targets: string[],
): CopyResult {
  const available = new Set(checkout.skills.map((s) => s.name));
  const unknown = (names ?? []).filter((n) => !available.has(n));
  if (unknown.length > 0) {
    fail(
      "SKILL_NOT_FOUND",
      `Unknown skill${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ")}`,
      2,
      "Run gpc install-skills --list to see the skills in this version.",
    );
  }
  const selected = names
    ? checkout.skills.map((s) => s.name).filter((n) => names.includes(n))
    : checkout.skills.map((s) => s.name);

  const written: string[] = [];
  const seen = new Set<string>();
  const keptLinks: string[] = [];
  for (const target of targets) {
    const real = resolvedOrSelf(target);
    if (seen.has(real)) continue;
    seen.add(real);
    mkdirSync(target, { recursive: true });
    for (const name of selected) {
      const dest = join(target, name);
      if (isLink(dest) && existsSync(dest)) {
        keptLinks.push(dest); // a working link, usually to the copy in another target
        continue;
      }
      // A broken link or a real folder is replaced (rmSync never follows links).
      rmSync(dest, { recursive: true, force: true });
      cpSync(join(checkout.dir, name), dest, {
        recursive: true,
        filter: (src) => !lstatSync(src).isSymbolicLink(),
      });
    }
    written.push(target);
  }
  return { installed: selected, targets: written, keptLinks };
}

function isLink(path: string): boolean {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

export function skillTargets(opts: { global: boolean; cwd: string; home: string }): string[] {
  const base = opts.global ? opts.home : opts.cwd;
  return [join(base, ".agents/skills"), join(base, ".claude/skills")];
}
