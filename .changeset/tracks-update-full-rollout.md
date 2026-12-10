---
"@gpc-cli/core": patch
"@gpc-cli/cli": patch
---

`tracks update --file` no longer sends `userFraction: 1` to Google (rejected with a 400): a fraction of 1 is sent as a full `completed` release, a staged fraction with no status defaults to `inProgress`, and a numeric-string fraction is read as a number, and a conflicting status, an invalid fraction or missing versionCodes fails before any edit is opened (`RELEASE_STATUS_CONFLICT` / `RELEASE_INVALID_FRACTION` / `TRACK_MISSING_VERSION_CODES`, exit 2) with a suggestion that names the JSON fields. Same rules as `releases upload --rollout` (GH #129).
