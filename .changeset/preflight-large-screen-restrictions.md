---
"@gpc-cli/core": minor
"@gpc-cli/cli": minor
---

Preflight reports `large-screen-restrictions-ignored` (info) for activities with a locked `screenOrientation`, `resizeableActivity="false"` (activity or application), `minAspectRatio` or `maxAspectRatio`. Android 16 and later ignore these on displays 600dp and wider, and at API 37 (required by Google Play from August 2027) the `PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY` opt-out has no effect. The finding names each affected activity, including library activities, and skips games. The manifest parser's resource-id fallback table was corrected against the Android SDK (several ids pointed at the wrong attributes); attribute names are read first, so existing results do not change.
