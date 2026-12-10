---
"@gpc-cli/core": minor
"@gpc-cli/cli": minor
---

New `size-dex-optimization` preflight finding. An app with more than 10 MB of DEX code is reminded that from February 15, 2027 Google Play requires at least 25% coverage across optimization, shrinking and obfuscation (games: above 50 MB). It is a warning when the bundle has no R8 mapping file, which means it was very likely built without R8, and info otherwise.
