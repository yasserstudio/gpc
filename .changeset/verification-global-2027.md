---
"@gpc-cli/core": patch
"@gpc-cli/cli": patch
---

Developer verification dates follow Google's update: after the September 30, 2026 start in Brazil, Indonesia, Singapore and Thailand, the global rollout begins in January 2027 and expands over several months, and Google asks every developer to verify and register their apps by March 1, 2027. The preflight `policy-developer-verification` advisory, `gpc verify`, `gpc verify checklist` and `gpc doctor` now say so (they still described the four-country phase only). Wording only: `gpc verify --json` keeps its `enforcement` fields unchanged.

The timeline now lives in one core module (`DEVELOPER_VERIFICATION`, `describeVerificationDeadline`), so `gpc doctor` no longer keeps quoting March 1, 2027 after that date passes, and the signing-key reminders in `gpc doctor` and `gpc preflight` point at the same date.
