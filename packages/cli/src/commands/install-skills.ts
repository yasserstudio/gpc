import { Option, type Command } from "commander";
import { homedir } from "node:os";
import { formatOutput } from "@gpc-cli/core";
import { getOutputFormat } from "../format.js";
import { green, dim } from "../colors.js";
import { requireConfirm } from "../prompt.js";
import { isDryRun } from "../dry-run.js";
import {
  GPC_SKILLS_REPO,
  checkoutSkills,
  copySkills,
  resolveSkillsSource,
  skillTargets,
} from "../skills-installer.js";

const BANNER = `
 ██████╗ ██████╗  ██████╗
██╔════╝ ██╔══██╗██╔════╝    Agent Skills Installer
██║  ███╗██████╔╝██║         Skills for AI-assisted
██║   ██║██╔═══╝ ██║         Google Play workflows
╚██████╔╝██║     ╚██████╗
 ╚═════╝ ╚═╝      ╚═════╝
`;

interface InstallSkillsOptions {
  list?: boolean;
  global?: boolean;
  all?: boolean;
  skill?: string[];
  repo?: string;
  ref?: string;
}

export function registerInstallSkillsCommand(program: Command): void {
  program
    .command("install-skills")
    .description("Install GPC agent skills from a pinned, reviewed gpc-skills commit")
    .option("-l, --list", "List the skills in the pinned version without installing")
    .option("-y, --yes", "Skip the confirmation prompt")
    .option("-g, --global", "Install under your home folder instead of the current project")
    .addOption(new Option("--all", "Install every skill without prompting").conflicts("skill"))
    .option("--skill <names...>", "Install only these skills (default: all)")
    .option("--repo <owner/name>", `Custom skills repository (default: ${GPC_SKILLS_REPO})`)
    .option("--ref <sha>", "Full commit sha to install (required with --repo)")
    .action(async (opts: InstallSkillsOptions, cmd: Command) => {
      const json = getOutputFormat(program, {}) === "json";
      const source = resolveSkillsSource({ repo: opts.repo, ref: opts.ref });
      const label = `${source.repo}@${source.ref.slice(0, 12)}${
        source.version ? ` (${source.version})` : ""
      }`;

      if (!json) console.log(BANNER);

      // Ask before any network or temp-dir work, so a declined or interrupted
      // prompt leaves nothing behind.
      const targets = skillTargets({
        global: Boolean(opts.global),
        cwd: process.cwd(),
        home: homedir(),
      });
      if (!opts.list && isDryRun(cmd)) {
        const plan = {
          dryRun: true,
          repo: source.repo,
          ref: source.ref,
          version: source.version,
          skills: opts.skill ?? "all",
          targets,
        };
        if (json) console.log(formatOutput(plan, "json"));
        else
          console.log(
            `[dry-run] Would install ${plan.skills === "all" ? "all skills" : opts.skill!.join(", ")} from ${label} into ${targets.join(" and ")}. Nothing fetched or written.`,
          );
        return;
      }

      if (!opts.list && !opts.all) {
        const what = opts.skill ? opts.skill.join(", ") : "all skills";
        await requireConfirm(`Install ${what} from ${label} into ${targets.join(" and ")}?`, cmd);
      }

      if (!json) console.log(`Fetching ${label} with git...`);
      const checkout = checkoutSkills(source);
      try {
        if (opts.list) {
          if (json) {
            console.log(
              formatOutput(
                { repo: source.repo, ref: checkout.ref, skills: checkout.skills },
                "json",
              ),
            );
            return;
          }
          const width = Math.max(...checkout.skills.map((s) => s.name.length), 5);
          console.log(`\n${"SKILL".padEnd(width)}  VERSION`);
          for (const s of checkout.skills) console.log(`${s.name.padEnd(width)}  ${s.version}`);
          console.log(`\n${checkout.skills.length} skills at ${checkout.ref}`);
          return;
        }

        const result = copySkills(checkout, opts.skill, targets);

        if (json) {
          console.log(
            formatOutput(
              {
                repo: source.repo,
                ref: checkout.ref,
                version: source.version,
                installed: result.installed,
                targets: result.targets,
                keptLinks: result.keptLinks,
              },
              "json",
            ),
          );
          return;
        }

        console.log("");
        for (const name of result.installed) console.log(`  ${green("✓")} ${name}`);
        console.log(`\nInstalled ${result.installed.length} skills into:`);
        for (const t of result.targets) console.log(`  ${t}`);
        for (const link of result.keptLinks) {
          console.log(dim(`  kept existing link ${link}`));
        }
        console.log(`\nCommit: ${checkout.ref}`);
      } finally {
        checkout.cleanup();
      }
    });
}
