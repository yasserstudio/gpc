---
"@gpc-cli/core": minor
"@gpc-cli/cli": minor
---

`gpc publish --copy-notes-from <track>` reuses the release notes of the latest release on another track, in every language, the same way `gpc releases upload --copy-notes-from` does (GH #123). It cannot be combined with `--notes`, `--notes-dir` or `--notes-from-git` (exit 2), and the copied notes go through the same pre-upload checks. Core `publish` takes already-resolved notes in a new `releaseNotes` option.
