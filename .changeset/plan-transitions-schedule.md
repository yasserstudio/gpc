---
"@gpc-cli/core": minor
"@gpc-cli/cli": minor
"@gpc-cli/api": patch
---

New experimental `gpc purchases subscription schedule-transition` moves a subscriber to the base plan's transition target at a renewal, for example from a student plan to the standard plan. `--mode tentative|definite` is required (a definite transition can never be cancelled), and the time is `--effective-after <rfc3339>` or `--in-days <n>`, 30 to 397 days ahead. GPC reads the purchase first and stops if the base plan has no transition target or a transition is already scheduled or completed (new `TRANSITION_*` error codes); non-interactive runs need `--yes`. `subscription get` shows the transition in `planTransition`, `transitionAt` and `transitionPrice` rows, including a target that is not scheduled yet. New guide: Plan transitions. Not yet run against a real transition-enabled purchase.
