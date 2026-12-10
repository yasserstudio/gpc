---
outline: deep
---

<CommandHeader
  name="gpc install-skills"
  description="Install GPC agent skills for AI-assisted Google Play workflows."
  usage="gpc install-skills [options]"
  :badges="['--json']"
/>

## Synopsis

```bash
gpc install-skills [options]
```

GPC installs its agent skills from one reviewed commit of the [gpc-skills repository](https://github.com/yasserstudio/gpc-skills). Each GPC version pins a commit, fetches exactly that commit with `git`, checks that what it fetched is that commit, and copies the `gpc-*` skill folders into your project. No npm package runs during the install. Requires `git` on your PATH.

## Options

| Option                | Description                                                               |
| --------------------- | ------------------------------------------------------------------------- |
| `-l, --list`          | List the skills in the pinned version without installing                  |
| `-y, --yes`           | Skip the confirmation prompt                                              |
| `-g, --global`        | Install under your home folder instead of the current project             |
| `--all`               | Install every skill without prompting. Cannot be combined with `--skill`. |
| `--skill <names...>`  | Install only these skills (default: all)                                  |
| `--repo <owner/name>` | Custom GitHub skills repository (default: `yasserstudio/gpc-skills`)      |
| `--ref <sha>`         | Full 40-character commit sha to install. Required with a custom `--repo`. |

Add the global `--dry-run` flag to see the commit, skills and folders without fetching or writing anything:

```bash
gpc --dry-run install-skills
```

## Where skills go

| Scope             | Folders                                     |
| ----------------- | ------------------------------------------- |
| Project (default) | `.agents/skills/` and `.claude/skills/`     |
| `--global`        | `~/.agents/skills/` and `~/.claude/skills/` |

`.agents/skills/` is read by most coding agents; `.claude/skills/` is where Claude Code looks. Each `gpc-*` folder GPC installs is replaced with the pinned copy. Other skills in those folders are left alone. If a skill folder is a symlink, GPC keeps the link, and if `.claude/skills` points at `.agents/skills`, the skills are written once.

## Examples

### Install the pinned skills

```bash
gpc install-skills
```

GPC prints the repository, the commit and the gpc-skills version, asks once, then lists what it installed and where.

### List the skills in this version

```bash
gpc install-skills --list
```

### Install everything, no prompts

```bash
gpc install-skills --all
```

### Install two skills globally

```bash
gpc install-skills -g -y --skill gpc-release-flow gpc-preflight
```

### Install from a fork

```bash
gpc install-skills --repo your-org/gpc-skills --ref 0123456789abcdef0123456789abcdef01234567
```

A custom repository always needs `--ref` with a full commit sha you have reviewed. Branch names, tags and short shas are refused because they can point at different code later.

### JSON output

```bash
gpc install-skills --yes --output json
```

```json
{
  "repo": "yasserstudio/gpc-skills",
  "ref": "a48d2188fd84ca51190159b1d91da0dbc95bffc3",
  "version": "v1.37.1",
  "installed": ["gpc-android-cli-interop", "gpc-ci-integration", "..."],
  "targets": ["/path/to/project/.agents/skills", "/path/to/project/.claude/skills"],
  "keptLinks": []
}
```

### Update skills

Skills move with GPC: update GPC (`gpc update`), then run `gpc install-skills` again to get the commit the new version pins. `gpc skills check` shows the installed versions.

## Errors

| Code                      | Exit | Meaning                                                                  |
| ------------------------- | ---- | ------------------------------------------------------------------------ |
| `SKILLS_REF_REQUIRED`     | 2    | A custom `--repo` was given without `--ref`                              |
| `SKILLS_REF_INVALID`      | 2    | `--ref` is not a full 40-character lowercase commit sha                  |
| `SKILLS_REPO_INVALID`     | 2    | `--repo` is not a GitHub `owner/name`                                    |
| `SKILL_NOT_FOUND`         | 2    | A `--skill` name is not in that commit (nothing was written)             |
| `GIT_NOT_FOUND`           | 1    | `git` is not installed or not on PATH                                    |
| `SKILLS_PIN_MISMATCH`     | 1    | The fetched commit is not the requested one (nothing was written)        |
| `SKILLS_COMMIT_NOT_FOUND` | 2    | The repository or the commit does not exist (check `--repo` and `--ref`) |
| `SKILLS_FETCH_FAILED`     | 5    | The commit could not be fetched (network or git error)                   |

## Available Skills

See [Agent Skills](../advanced/skills#available-skills) for the full list.

## How Skills Work

Skills are structured guides installed to `.agents/skills/` and `.claude/skills/` that teach AI coding assistants how to use GPC. They are not plugins and do not change how the CLI behaves. Instead, they provide context and procedures that AI assistants follow when helping you with Google Play tasks.

Each skill contains:

- `SKILL.md`: instructions and procedures
- `references/`: detailed documentation for specific topics
- `scripts/`: detection scripts for environment checks
- `evals/`: test cases for skill quality

## Related

- [Agent Skills guide](../advanced/skills): full documentation on skills
- [Plugin Development](../advanced/plugins): extend GPC with plugins
- [gpc-skills repository](https://github.com/yasserstudio/gpc-skills)
