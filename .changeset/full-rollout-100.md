---
"@gpc-cli/core": patch
"@gpc-cli/cli": patch
---

`--rollout 100` now releases to all users instead of failing. Google accepts a staged rollout fraction only below 1, and GPC sent 100% as a fraction of 1.0, so `gpc publish`, `releases upload`, `releases promote` and `releases assign` failed with "User fraction must be ... lower than one" (GH #129). A 100% rollout is now sent as a completed release with no fraction. `releases rollout increase --to 100` and a release train stage with `"rollout": 100` now complete the rollout.

`releases upload --rollout 10` without `--status` failed too: `--status` defaulted to `completed`, and Google rejects a completed release with a fraction ("COMPLETED release must not have fraction"). A staged rollout is now sent as `inProgress` unless you pass `--status halted`.

A `--status` that Google would reject next to the rollout (`--rollout 100 --status inProgress`, `--rollout 10 --status completed`) now fails before any upload, release notes or dry-run output, with the new code `RELEASE_STATUS_CONFLICT` (exit 2). The SDK exports `resolveReleaseRollout` for the same check.
