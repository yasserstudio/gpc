# @gpc-cli/cli

## 1.3.0

### Minor Changes

- e721415: Google Play's adaptive quality requirements (announced November 18, 2026). `gpc verify checklist` gains two dated items: Tier 3 adaptive quality on foldables from April 2027 (games on large screens and foldables from August 2027), and 3 foldable screenshots alongside the 2 phone screenshots from April 2027 (games: 3 foldable plus 1 phone). New `targetSdk-api37-upcoming` preflight finding (info) when an AAB targets an API level below 37: new apps and updates must target API 37 from August 2027.
- a6ca537: `gpc install-skills` now installs the agent skills from one reviewed gpc-skills commit pinned in each GPC version, instead of running `npx skills add` on the latest code. It fetches that commit with `git`, checks the fetched commit matches, copies the `gpc-*` folders into `.agents/skills/` and `.claude/skills/` (`--global` for the home folder), and prints the commit. No npm package runs during the install, and `git` must be on PATH. New `--skill <names...>` installs a subset, `--ref <sha>` picks another commit, and `--output json` reports what was installed and where. Changed: the interactive agent picker of the `skills` CLI is gone, a custom `--repo` now requires `--ref` with a full commit sha, and `--list` lists the skills in the pinned commit. `gpc skills check` also scans `.claude/skills` in the project and `.agents/skills` in the home folder, and suggests `gpc install-skills`. These flag changes ship in a minor release under the stability policy's security rule (an unsafe default is fixed in the next release): installing whatever code was latest at install time was that unsafe default. `--all` used to mean "every agent, no prompts" and now means "every skill, no prompt". The root `--dry-run` now shows the plan without fetching or writing. A missing repository or commit is `SKILLS_COMMIT_NOT_FOUND` (exit 2). The documented `GPC_SKILLS_REPO` environment variable never existed and was removed from the docs.
- ebb885c: New experimental `gpc purchases subscription schedule-transition` moves a subscriber to the base plan's transition target at a renewal, for example from a student plan to the standard plan. `--mode tentative|definite` is required (a definite transition can never be cancelled), and the time is `--effective-after <rfc3339>` or `--in-days <n>`, 30 to 397 days ahead. GPC reads the purchase first and stops if the base plan has no transition target or a transition is already scheduled or completed (new `TRANSITION_*` error codes); non-interactive runs need `--yes`. `subscription get` shows the transition in `planTransition`, `transitionAt` and `transitionPrice` rows, including a target that is not scheduled yet. New guide: Plan transitions. Not yet run against a real transition-enabled purchase.
- 7438390: New `size-dex-optimization` preflight finding. An app with more than 10 MB of DEX code is reminded that from February 15, 2027 Google Play requires at least 25% coverage across optimization, shrinking and obfuscation (games: above 50 MB). It is a warning when the bundle has no R8 mapping file, which means it was very likely built without R8, and info otherwise.
- 3a1878e: Preflight reports `large-screen-restrictions-ignored` (info) for activities with a locked `screenOrientation`, `resizeableActivity="false"` (activity or application), `minAspectRatio` or `maxAspectRatio`. Android 16 and later ignore these on displays 600dp and wider, and at API 37 (required by Google Play from August 2027) the `PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY` opt-out has no effect. The finding names each affected activity, including library activities, and skips games. The manifest parser's resource-id fallback table was corrected against the Android SDK (several ids pointed at the wrong attributes); attribute names are read first, so existing results do not change.
- 8b7cddf: New `policy-manage-contacts-declaration` preflight advisory (info). An app that requests `MANAGE_CONTACTS` is reminded that from August 25, 2027 Google Play requires a Play Console declaration for it, and allows it only when the system contact pickers and contact intents cannot serve the app's core functionality.
- d4ef4a3: `gpc publish --copy-notes-from <track>` reuses the release notes of the latest release on another track, in every language, the same way `gpc releases upload --copy-notes-from` does (GH #123). It cannot be combined with `--notes`, `--notes-dir` or `--notes-from-git` (exit 2), and the copied notes go through the same pre-upload checks. Core `publish` takes already-resolved notes in a new `releaseNotes` option.
- 30646dd: `gpc verify checklist` gains a dated `trader-status-declared` item: Google Play requires every developer to declare trader or non-trader status in Play Console by February 1, 2027, because Play becomes an online marketplace in the EEA and the UK on March 1, 2027. There is no Play API for the declaration, so the item is a reminder with Google's help link. Core exports `TRADER_STATUS` with the dates.

### Patch Changes

- 13cd44e: `gpc verify checklist` dates the memory and DEX requirements to February 15, 2027 (Google's December 9, 2026 update), with the DEX scope (apps with more than 10 MB of DEX code, games more than 50 MB) and the new enforcement actions (update limits, paused new installs). The plan transitions guide states the January 27, 2027 disclosure deadline for subscriptions with eligibility-based discounts.
- b953c25: `tracks update --file` no longer sends `userFraction: 1` to Google (rejected with a 400): a fraction of 1 is sent as a full `completed` release, a staged fraction with no status defaults to `inProgress`, and a numeric-string fraction is read as a number, and a conflicting status, an invalid fraction or missing versionCodes fails before any edit is opened (`RELEASE_STATUS_CONFLICT` / `RELEASE_INVALID_FRACTION` / `TRACK_MISSING_VERSION_CODES`, exit 2) with a suggestion that names the JSON fields. Same rules as `releases upload --rollout` (GH #129).
- Updated dependencies [e721415]
- Updated dependencies [17b8e04]
- Updated dependencies [13cd44e]
- Updated dependencies [ebb885c]
- Updated dependencies [7438390]
- Updated dependencies [3a1878e]
- Updated dependencies [8b7cddf]
- Updated dependencies [d4ef4a3]
- Updated dependencies [b953c25]
- Updated dependencies [30646dd]
  - @gpc-cli/core@0.13.0
  - @gpc-cli/api@1.3.1

## 1.2.1

### Patch Changes

- 0dc4b70: `--rollout 100` now releases to all users instead of failing. Google accepts a staged rollout fraction only below 1, and GPC sent 100% as a fraction of 1.0, so `gpc publish`, `releases upload`, `releases promote` and `releases assign` failed with "User fraction must be ... lower than one" (GH #129). A 100% rollout is now sent as a completed release with no fraction. `releases rollout increase --to 100` and a release train stage with `"rollout": 100` now complete the rollout.

  `releases upload --rollout 10` without `--status` failed too: `--status` defaulted to `completed`, and Google rejects a completed release with a fraction ("COMPLETED release must not have fraction"). A staged rollout is now sent as `inProgress` unless you pass `--status halted`.

  A `--status` that Google would reject next to the rollout (`--rollout 100 --status inProgress`, `--rollout 10 --status completed`) now fails before any upload, release notes or dry-run output, with the new code `RELEASE_STATUS_CONFLICT` (exit 2). The SDK exports `resolveReleaseRollout` for the same check.

- 1ecb1cb: Docs and help taught permission names Google does not accept. `gpc users invite/update --role` takes Google's developer-level values (`CAN_SEE_ALL_APPS`, `CAN_VIEW_FINANCIAL_DATA_GLOBAL`, ...; there is no `ADMIN`), and `--grant` and `gpc grants --permissions` take the app-level values (`CAN_ACCESS_APP`, `CAN_MANAGE_TRACK_APKS`, ...). The users and grants pages, the `grants create --help` example and the llms files now list the real values, and the docs check rejects any other value. GPC still sends the values as given.
- ef5ad7b: Developer verification dates follow Google's update: after the September 30, 2026 start in Brazil, Indonesia, Singapore and Thailand, the global rollout begins in January 2027 and expands over several months, and Google asks every developer to verify and register their apps by March 1, 2027. The preflight `policy-developer-verification` advisory, `gpc verify`, `gpc verify checklist` and `gpc doctor` now say so (they still described the four-country phase only). Wording only: `gpc verify --json` keeps its `enforcement` fields unchanged.

  The timeline now lives in one core module (`DEVELOPER_VERIFICATION`, `describeVerificationDeadline`), so `gpc doctor` no longer keeps quoting March 1, 2027 after that date passes, and the signing-key reminders in `gpc doctor` and `gpc preflight` point at the same date.

- Updated dependencies [0dc4b70]
- Updated dependencies [ef5ad7b]
  - @gpc-cli/core@0.12.1

## 1.2.0

### Minor Changes

- 1a701f4: `subscriptions offers create --retention cohort|per-user --offer-id <id> --discount <fraction>` builds a retention offer from its base plan (billing period and regions copied); `--activate` also activates it. `offers update` accepts `--start`, `--end`, `--min-duration`, `--multiple-claims` and `--cooldown`.
- cd69e86: Experimental `gpc purchases subscription cancel-transition <token> --product-id <id> [--etag]` cancels a pending plan transition (Google's `cancelPlanTransition`). Non-interactive runs need `--yes`.
- d85f403: v1 `defer` reads the current expiry through the v2 API, so it works until defer shuts down on August 31, 2028 (`SUBSCRIPTION_LINE_ITEM_NOT_FOUND`, `SUBSCRIPTION_EXPIRY_UNKNOWN`). `rtdn decode` marks notification type 8 and `subscriptionId` as deprecated. The v1 `acknowledge` deprecation warning is removed: Google has not deprecated it.
- 94d663e: New error codes `API_REGIONS_VERSION_TOO_OLD`, `API_REGIONS_VERSION_INVALID` and `API_OFFER_NOT_DRAFT` explain three Google errors that used to fall through to a generic message.
- b5f4fb7: A file saved from `subscriptions offers get` or `subscriptions get` and passed back to `update` no longer sends read-only fields in the update mask.
- 4699b16: **Breaking for CI scripts:** `purchases subscription cancel`, `cancel-v2`, `defer`, `defer-v2`, `target-offer` and `untarget-offer` now need `--yes` in a non-interactive run (CI, piped stdin, `--no-interactive`), like refunds already do. Without it they fail with `CONFIRMATION_REQUIRED` (exit 2) and send nothing. They used to confirm themselves. `--dry-run` needs no `--yes`. `defer --expiry` must be an RFC 3339 time with a time zone (`SUBSCRIPTION_EXPIRY_INVALID`), and `cancel-v2 --type` must be one of Google's two types (`CANCELLATION_TYPE_INVALID`). Both checks also run on `--dry-run`. Dry runs show only the start of a purchase token.
- f9f7a49: Accepted retention offers: `rtdn decode` names notification type 21 `SUBSCRIPTION_PLAN_TRANSITION_UPDATED` (a plan transition was updated, for example when a subscriber accepts a retention offer) and, in table output, points at `gpc purchases subscription get`. That command's table now shows a `planTransition` row (state, target offer, expected time). API types add `PlanTransitionDetails`, `TransitionInfo` and `TransitionState` under `autoRenewingPlan`.
- 9d1f124: Per-user retention offers: new `gpc purchases subscription target-offer <token> --offer <id>` and `untarget-offer` target or remove a `retentionPerUserRule` offer for one subscriber (Google's `activateOfferTargeting` / `deactivateOfferTargeting`). Google's documented failures map to `OFFER_NOT_PER_USER`, `OFFER_NEVER_ACTIVATED` and `SUBSCRIPTION_EXPIRED` with Google's text kept in `details`. `purchases subscription get` lists targeted offers, and the API types include `developerTargetedOffers`.
- 95653f2: Retention offers: `offers create` and `offers update` check a retention offer file against Google's retention rules before calling the API and list every problem at once (`RETENTION_OFFER_INVALID`, exit 2). New `gpc subscriptions offers template retention [--per-user]` prints a starting file. API types cover `retentionRule`, `retentionPerUserRule`, `startTime` and `endTime`.
- ba22105: `purchases subscription cancel-v2` and `revoke` accept `--etag`: Google applies the request only if the subscription has not changed since you read the etag with `subscription get`. A mismatch fails with `SUBSCRIPTION_ETAG_MISMATCH` (exit 4); a blank `--etag` fails with `SUBSCRIPTION_ETAG_BLANK` (exit 2) rather than dropping the guard. Without the flag, no etag is sent. The `cancel-v2` docs now list Google's real cancellation types (`USER_REQUESTED_STOP_RENEWALS`, `DEVELOPER_REQUESTED_STOP_PAYMENTS`). API types: optional `etag` on the cancel and revoke contexts.

### Patch Changes

- 87ed7b6: Preflight: `billing-library-deprecated` findings now name Google's Android CLI skill that automates the Play Billing Library upgrade (`android skills add play-billing-library-version-upgrade`), next to the migration guide link.
- a5162b2: A `vitals.thresholds` config value that is blank, `true`/`false` or not a number is now rejected with `THRESHOLD_INVALID` (exit 2) by `gpc vitals <metric>`, `gpc watch` and `gpc releases rollout increase --vitals-gate`, as `gpc status` already did. It used to be read as 0, so a gate fired on any crash and `gpc watch --on-breach halt` could halt a healthy rollout. The check runs before credentials are resolved, and on `--dry-run` for the rollout gate. Core exports `readConfigThreshold` and `configVitalThresholds`, the shared readers.
- Updated dependencies [87ed7b6]
- Updated dependencies [a5162b2]
- Updated dependencies [4699b16]
- Updated dependencies [f9f7a49]
- Updated dependencies [9d1f124]
- Updated dependencies [95653f2]
- Updated dependencies [ba22105]
  - @gpc-cli/core@0.12.0
  - @gpc-cli/api@1.3.0

## 1.1.0

### Minor Changes

- 9767631: **CI impact:** `gpc preflight` now fails the default `failOn: "error"` for an AAB built on Google Play Billing Library 7 or older. This matches Google Play, which stopped accepting new apps and app updates on Billing Library 7 after its November 1, 2026 extension deadline, so the fix is to move to Billing Library 8 or later. For a pipeline that never uploads to Google Play, `"disabledRules": ["billing-library-deprecated"]` turns the check off.

  New Google Play Billing Library version check in the policy scanner. When an app holds `com.android.vending.BILLING`, preflight reads the library version from the manifest and rates it against Google's deprecation deadlines on the day of the scan: error after the extension deadline, warning after the update deadline, info in the 12 months before it. A billing app whose version cannot be read gets a `billing-library-version-unknown` info finding. AAB only.

- 14e7434: New `policy-local-network-declaration` preflight advisory (info). When an app targeting Android 17 (API 37) or higher requests `ACCESS_LOCAL_NETWORK`, preflight reminds you that Google Play requires a Play Console declaration for it from August 25, 2027, and allows it only when device pickers are insufficient. Apps targeting API 36 or lower get no finding.

### Patch Changes

- c8ebaee: `gpc apps info --app <package>` now shows that app instead of the profile's app, as `--app` does on every other command. A malformed package name is rejected with `INVALID_PACKAGE_NAME` before any API call. The `gpc status --threshold` help now states that its values are percent, unlike config thresholds, which are fractions.
- 2299355: `gpc status` now rates a cached status against the thresholds of the current run. A status served from the cache (while the cache entry is fresh, or with `--cached`) kept the thresholds of the run that fetched it, so `--threshold` and config `vitals.thresholds` were ignored until the entry expired, and a loose threshold from one run could let a later CI gate pass. Core exports `applyVitalThresholds` for SDK users who cache statuses themselves.
- `gpc status` gates no longer pass on data that cannot answer them. A fresh cache is reused only when it holds every requested section for the same `--days` and `--review-days` windows and recorded no errors; otherwise the run fetches live, and `--cached` fails with `STATUS_NO_CACHE` (exit 2). A `--ttl` that is not a number exits 2 instead of serving a cache of any age. With a threshold set, vitals that cannot be read exit 4 (`STATUS_VITALS_UNREADABLE`) instead of 0. `--all-apps` exits with the failing app's error code when an app fails, instead of 0.
- 6be8dbe: `gpc status` now rejects a rate threshold that can never work, as the docs already promised. A config `vitals.thresholds` rate of 1 or more, or one that is negative, blank or not a number, and a `--threshold` value of 100 percent or more, negative or not a number, exit with `THRESHOLD_INVALID` (exit 2) before any API call, instead of leaving the gate silently open. A `--threshold` value replaces the config value for that metric, as in `gpc vitals`.
- Updated dependencies [9767631]
- Updated dependencies [14e7434]
- Updated dependencies [190d33f]
- Updated dependencies [2299355]
  - @gpc-cli/core@0.11.0
  - @gpc-cli/api@1.2.0

## 1.0.1

### Patch Changes

- 4464a04: `HTTPS_PROXY` / `HTTP_PROXY` now work on Node 26. Node 26's built-in `fetch` stopped reading the proxy setting GPC installed, so on Node 26 Google Play API requests, and their OAuth tokens, went direct even with a proxy configured. Node 22 and 24 were not affected, and neither was the standalone binary. Two related `NO_PROXY` changes: an empty lowercase `no_proxy=` no longer hides a set `NO_PROXY`, and a `NO_PROXY` domain now also covers its subdomains (`NO_PROXY=googleapis.com` sends `androidpublisher.googleapis.com` direct). The minimum Node version is now 20.18.1.
- Updated dependencies [8b0ef62]
  - @gpc-cli/core@0.10.8

## 1.0.0-rc.1

### Patch Changes

- Release candidate for 1.0.0, with the fixes from the pre-1.0 security review. Refunds, chargeback responses, subscription revokes and external-transaction refunds need `--yes` in non-interactive runs (`CONFIRMATION_REQUIRED`, exit 2); `--dry-run` is exempt. `gpc vitals` and `anomalies list` rethrow a Reporting API 403 (exit 4) instead of printing empty data, and `--threshold` with no metric value fails with `THRESHOLD_NO_DATA` (exit 6). Commander usage errors exit 2. `--pending-refund-token` is redacted from webhook payloads and plugin hook arguments. Report files are tightened to 0600 before writing. `isNewerVersion` understands prereleases, so release-candidate users are offered the final release.
- Updated dependencies
  - @gpc-cli/core@0.10.6

## 0.9.99

### Patch Changes

- `gpc external-transactions refund` now sends the refund time Google Play requires on every refund, and partial refunds need a unique `--refund-id`, which Google also requires. Previously neither was sent, so Google Play rejected refunds reported through GPC. New `--refund-id` and `--refund-time` (default: now) options. A refund must now say which kind it is (`--full` or `--partial-amount`); a partial refund also needs `--currency` and a positive amount in micros. Invalid options fail with `EXT_TXN_REFUND_INVALID` (exit 2) before anything is sent. The core package exports `buildExternalTransactionRefund`.
- Aligned with Google Play Developer API revision 20260924 (new fields only; no new endpoints). External transactions accept `externalContentLinkDetails` for Google's US external content links program, and one-time product offers accept `gameRewardOffer` for Play Games Rewards. Both already passed through `--file` unchanged, so they are now typed and documented, and the docs note the program's reporting deadlines. The SDK's `OneTimeOffer` type now matches Google's schema: `regionalPricingAndAvailabilityConfigs` is a list of `{ regionCode, availability, relativeDiscount | absoluteDiscount | noOverride }`, `preOrderOffer`/`discountedOffer` are typed, and the fields Google never accepted (`regionalConfigs`, `otherRegionsConfig`) are removed. `OneTimeProductPurchaseOption.regionalPricingAndAvailabilityConfigs` is likewise typed as the list Google returns (`{ regionCode, availability, price }`), not an object keyed by region. That is a type-level breaking change for SDK users only; CLI behavior is unchanged. The one-time product offer docs had described a subscription-style payload that Google rejects and now show the real one.
- `gpc preflight` now estimates what one device downloads from an App Bundle instead of adding up the whole `.aab` file (#116). A device receives only its own ABI, so a multi-ABI Flutter or React Native bundle is no longer flagged as several times its real size. Debug symbols and other `BUNDLE-METADATA/`, the bundle signature, and on-demand or fast-follow modules and asset packs are left out too. `native-libs-large` also measures the largest single ABI. The default `maxDownloadSizeMb` is now 200, the size at which Google Play shows users on mobile data a large-download dialog. A threshold you set in `.preflightrc.json` is unchanged; if you run with `--fail-on warning` and no threshold of your own, a download between 150 and 200 MB no longer fails the run. APKs are still measured whole. The example `.preflightrc.example.json` now uses the current `targetSdkMinimum` (36) and a real rule ID in `severityOverrides` (`size-over-limit`; the old `size-exceeds-warning` never matched a rule).

  `foreground-service-type-missing` no longer raises an error for every service without a `foregroundServiceType`. Only services that call `startForeground()` need a type, and ordinary library services (Firebase, WorkManager, push SDKs) made a typical Flutter app fail the default `--fail-on error` gate with around 18 false errors. It is now a single warning, raised only when the app requests `FOREGROUND_SERVICE` but no service declares any type.

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @gpc-cli/core@0.10.5
  - @gpc-cli/api@1.1.4

## 0.9.98

### Patch Changes

- ce701f2: `gpc doctor` no longer reports GPC's own config keys as unknown: the plugin approval keys GPC writes itself, the documented `vitals`, `games`, and `reports` sections, and the path it records for a project config file.
- f5f4f49: Proxy support is now reliable and safe on npm installs. `HTTPS_PROXY` / `HTTP_PROXY` are applied through a bundled dependency instead of one that happened to be installed, `NO_PROXY` is honored, and a proxy that cannot be applied stops the command with `NETWORK_ERROR` (exit 5) instead of silently sending requests, and their OAuth tokens, around it. Proxy URLs are no longer printed in errors or `gpc doctor` output.
- Updated dependencies [fd267f9]
- Updated dependencies [0475150]
- Updated dependencies [4e7b840]
  - @gpc-cli/core@0.10.4
  - @gpc-cli/api@1.1.3

## 0.9.97

### Patch Changes

- 761b5b0: Add Play Developer Reporting's anonymous RSS plus swap and bitmap memory usage metric sets, exposed as `gpc vitals memory-rss` and `gpc vitals memory-bitmap`.
- Updated dependencies [761b5b0]
  - @gpc-cli/api@1.1.2
  - @gpc-cli/core@0.10.3

## 0.9.96

### Patch Changes

- Add `gpc app-signing enroll` and `gpc app-signing rotate` for Play App Signing with a self-hosted Google Cloud KMS key (androidpublisher discovery rev 20260826).

  The new `appsigning` resource was missing from the client entirely. `client.appSigning.enroll()` and `client.appSigning.rotateKey()` now cover `appSigning:enrollApp` and `appSigning:rotateAppSigningKey`, with types built directly from the discovery doc: the `enrollNewApp` / `enrollExistingApp` oneof, `CloudKmsKey`, `CloudKmsKeyAndCert`, `RotatedCloudKmsKey`, `CertificateHashes`, and the `KeyRotationReason` enum.

  This is an advanced, enterprise-only API. Standard Play App Signing enrollment with Google-generated or Google-managed keys cannot be done through the API at all — it is a Play Console operation. Google's warning is carried verbatim-ish in the types, the client interface, the docs page, and the CLI itself: both subcommands print a prominent warning and require confirmation (skip with the global `--yes`) before anything is sent. Certificate and lineage files are read from disk and base64-encoded for the API's `bytes` fields, and an unusable `--reason` (including Google's forbidden `KEY_ROTATION_REASON_UNSPECIFIED`) is rejected as a usage error before the request goes out.

- Fix one-time product create and update failing with a 404. Google Play spells the one-time products resource two ways: every read and delete route uses `oneTimeProducts`, but the write (PATCH) route is lowercase `onetimeproducts`, and Play matches paths case-sensitively. GPC used the camelCase spelling everywhere, so `gpc one-time-products create` and `gpc one-time-products update` came back as a route-not-found error rather than saving the product. Those commands now use the route Google actually serves, and both spellings count against the same rate-limit bucket. Reads, deletes, and every batch command were already correct and are unchanged. (GH #107)

  Fix one-time product offer get, create, update, and delete failing the same way. Google Play does not publish single-offer endpoints at all -- only the batch ones -- so those four commands were calling routes that do not exist and returned a route-not-found error. They now go through Google's batch offer endpoints as single-item requests, with the same flags and output as before. Because the batch endpoints address one purchase option at a time, these four commands now need `--purchase-option <id>`; the `-` wildcard still works with `gpc otp offers list`, which is where you can look the ID up.

  Declare AI-generated store images. `gpc listings images upload` and `gpc listings images sync` gain `--ai-generated`, which records the developer attestation Google Play asks for when a screenshot, icon, or feature graphic was produced by AI. Leave the flag off and images upload exactly as before, with no declaration attached.

  Create device tier configurations for devices Play has not catalogued yet. `gpc device-tiers create` gains `--allow-unknown-devices`, so a config that names a just-launched model is accepted instead of rejected.

  Also fills in schema fields Google added to the Play Developer API: pending item removal on subscription purchase line items, unprotected split and standalone APK lists on generated APKs, and page counts on the reviews and voided purchases list responses.

- feat(cli): `gpc purchases orders review-refund` for chargeback disputes

  When a user disputes a charge, Google Play sends a `pendingRefundReviewNotification` and gives you
  24 hours to respond. The new command answers it via the `orders.reviewrefund` API (discovery rev
  20260826): pass the token from the notification, a refund preference (`approve`, `decline`,
  `neutral`), whether a sample or trial was offered, and optional usage evidence
  (`--consumption-percent`, `--usage-events-file`). `gpc rtdn decode` now recognises the
  notification and surfaces the token.

- Track Google Play's August 26, 2026 quality requirements. `gpc verify checklist` gains two dated items: the February 2027 memory quality thresholds (dynamic memory, bitmap memory, and DEX code optimization at a minimum of 25% coverage with R8 or another shrinking tool, with reduced visibility and publishing capabilities for apps that miss them), and the April 2027 Zero-Tap Sign-In requirement, which asks apps with sign-in to restore the signed-in state on a new device through the Android Restore Credentials API. Games are currently exempt from Zero-Tap Sign-In.

  Both items carry the action and the source link, and both are documented in the preflight deep-dive and the FAQ. There is no `gpc preflight` rule yet on purpose: Google has published the DEX number but not the dynamic memory or bitmap thresholds, which vary by app state and device performance class. A scanner follows once those numbers exist.

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @gpc-cli/api@1.1.1
  - @gpc-cli/core@0.10.2

## 0.9.95

### Patch Changes

- fix: global flags no longer swallow identically named subcommand flags (GH #103). `auth login --profile` now creates the profile, `init --app` and `install-skills --yes` are honored, and `migrate fastlane --dry-run` no longer writes files. A global `-p <name>` before the subcommand now applies to `auth login`/`auth logout` the same as the subcommand flag. Flags that never worked because of the collision were renamed: `reviews export --output` is now `--output-file`, `migrate fastlane --output` is now `--out-dir`, `status --notify` is now `--desktop-notify`, and `generated-apks download` / `system-apks download` `--output` are now `--output-file` (both previously failed on their own required option).

  Safety hardening that the fix surfaced: `setProfileConfig` merges over an existing profile instead of replacing it, so re-authenticating a profile can no longer drop its `app`/`developerId`/`reports` settings; `auth logout --profile` clears only that profile's credentials (removing the entry, and any active-profile pointer to it, only when nothing else remains); `deleteProfile` clears a dangling active-profile pointer; `auth login --adc --profile` is rejected instead of silently ignoring the profile; the login wizard defaults its profile prompt to a global `-p`; `doctor --fix` refuses to overwrite an existing config file that failed to load; and `status --watch` now delivers `--desktop-notify` notifications on each poll cycle.

- Updated dependencies
  - @gpc-cli/config@0.9.22
  - @gpc-cli/core@0.10.1

## 0.9.94

### Patch Changes

- bdd3a15: Wire plugin command-error and HTTP lifecycle hooks into the production CLI, include resolved non-secret options and positional arguments in command events, let plugin authors mark custom command fields as sensitive, and redact credential-bearing request, command, and webhook metadata before observers receive it.
- bdd3a15: Enforce third-party permissions from package manifests without allowing exported-name or npm-alias trust spoofing. Already-approved legacy package and stable file identities keep working with a deprecation warning and compatibility permissions, while ambiguous historical relative paths require reapproval and new approvals require explicit metadata. Export the first-party CI plugin through the conventional discovery entry.

  A plugin loaded from a loose file is now identified by its path rather than by whichever project encloses it, so `gpc plugins list` no longer attributes it to an unrelated package name. A package that sits beside the module, or that opts in by declaring `gpc.permissions`, still reports its own identity as before.

- Updated dependencies [5baf180]
- Updated dependencies [6d9fe13]
- Updated dependencies [bdd3a15]
- Updated dependencies [bdd3a15]
  - @gpc-cli/api@1.1.0
  - @gpc-cli/core@0.10.0
  - @gpc-cli/plugin-sdk@0.9.11
  - @gpc-cli/config@0.9.21

## 0.9.93

### Patch Changes

- Live Google Cloud Storage report download. `gpc reports list`, `gpc reports download stats`, and `gpc reports download financial` now fetch Play bulk-report CSVs directly from the account's GCS bucket (`pubsite_prod_<developerId>`) instead of erroring as unavailable. Discovery-first design: list a prefix, filter by month with digit-boundary matching, download, then gunzip and decode UTF-16 to clean UTF-8 CSV. Financial ZIP archives are unwrapped automatically (single CSV) or saved whole / inlined via `--json`. New flags: `--bucket`, `--dimension`, plus `reports.bucket` config and `GPC_REPORTS_BUCKET` env. `gpc doctor` gains a reports-bucket access probe and `gpc auth clear-cache` clears cached tokens without touching credentials.

  Least-privilege auth: the `devstorage.read_only` scope is requested only by the reports path (and the doctor probe), never by other commands; the token cache now keys tokens by scope so differently-scoped tokens cannot serve each other.

  Breaking (SDK surface only, CLI unaffected): `@gpc-cli/api` removes the non-functional `client.reports.list` endpoint and the `ReportBucket`/`ReportsListResponse` types (the Publisher API never served bulk reports); `@gpc-cli/core` replaces `downloadReport` with `downloadStatsReport`/`downloadFinancialReport` and changes the `listReports` signature to the GCS-backed form.

  Setup note: Play does not grant a service account access to the reports bucket automatically. Enable "View app information and download bulk reports (read-only)" for the service account in Play Console -> Users and permissions, and set `developerId` (or `reports.bucket`) so the bucket can be derived.

- Updated dependencies
  - @gpc-cli/core@0.9.78
  - @gpc-cli/auth@0.9.17
  - @gpc-cli/config@0.9.20
  - @gpc-cli/api@1.0.47

## 0.9.92

### Patch Changes

- 9ea66be: fix: `listings images sync --delete` now preserves screenshot display order. Previously it reconciled images by SHA-256 set only, so on a partial update the unchanged images kept their existing positions while changed ones were appended at the end, producing the wrong order (the Play Developer API has no reorder endpoint). It now compares the sorted local sequence against the remote sequence by hash _and_ position: a combo already in order is a no-op, otherwise the whole combo is cleared with a single `deleteAll` request and every local file re-uploaded in sorted order. This all happens inside the single edit `syncImages` already opens, so only the final state is validated at commit — the transient sub-minimum screenshot count that a per-edit delete/upload loop would commit (and that Google rejects for the default language with "too few screenshots for language …") never occurs. Additive sync (without `--delete`) is unchanged. `--delete` also no longer treats an absent local directory as an instruction to wipe that type: syncing a subset of image types leaves the remote images for types you keep only in the Console untouched, while a present-but-empty directory still clears its type explicitly.
- Updated dependencies [9ea66be]
  - @gpc-cli/core@0.9.77

## 0.9.91

### Patch Changes

- feat: `gpc preflight` and `gpc verify checklist` track Google Play's July 15, 2026 policy update. The `READ_CALL_LOG` finding points account-verification use cases to the Digital Credentials and SMS Retriever APIs, and a new advisory plus checklist step cover registering every app on your account in Play Console. Safe dependency updates and a docs/SEO refresh.
- Updated dependencies [13b3736]
  - @gpc-cli/core@0.9.76

## 0.9.90

### Patch Changes

- feat: `gpc doctor --score` / `--badge` release-readiness grade; `gpc reviews list --sort` presets + `gpc status --full` review insights; `gpc games … set-icon` and `push`/`pull` bulk sync; developer-verification advisory in preflight and verify checklist.
- Updated dependencies
  - @gpc-cli/core@0.9.75
  - @gpc-cli/api@1.0.46

## 0.9.89

### Patch Changes

- Updated dependencies
  - @gpc-cli/core@0.9.74

## 0.9.88

### Patch Changes

- Updated dependencies
  - @gpc-cli/core@0.9.73

## 0.9.85

### Patch Changes

- Fix the remaining `npm install` failure: `@gpc-cli/api` leaked `workspace:*` in its `peerDependencies`.

  v0.9.84 fixed `@gpc-cli/cli` and `@gpc-cli/core`, but `@gpc-cli/api` had not changed version, so it was skipped during publishing and its already-published manifest still carried `"@gpc-cli/auth": "workspace:*"` in `peerDependencies` — which a fresh `npm install -g @gpc-cli/cli` still could not resolve. This release republishes `@gpc-cli/api` (and bumps `core`/`cli` to depend on it) with the specifier resolved to a concrete version. The staged-publish step now also warns when an already-published, unchanged package still leaks the workspace protocol, so this can't be missed again.

- Updated dependencies
  - @gpc-cli/core@0.9.71
  - @gpc-cli/api@1.0.44

## 0.9.84

### Patch Changes

- Fix `npm install -g @gpc-cli/cli` failing with `EUNSUPPORTEDPROTOCOL` and honor `--regions-version`.
  - **Install fix (#61):** published packages since 0.9.77 carried unresolved `workspace:*` dependency specifiers, so a fresh `npm install` failed. The staged-publish step now resolves workspace specifiers to concrete versions before publishing (and refuses to publish if any remain), restoring a clean install.
  - **Regional pricing version (#78):** `--regions-version` is now sent to the Google Play API on `subscriptions create/update`, `subscriptions offers create/update`, `one-time-products create/update`, and `one-time-products offers create/update`. Previously the flag was accepted but ignored, so price/currency updates always used the default 2022/02 region list. Thanks to @softlion for the report and fix.

- Updated dependencies
  - @gpc-cli/core@0.9.70

## 0.9.83

### Patch Changes

- Response & usage quality: list commands now resume correctly and return a consistent, more faithful shape than the raw Google Play API.
  - fix(api): `paginateAll` now returns a real page-granular continuation token instead of always `undefined`, so `--limit` + `--next-page` can advance past the first batch (reviews, users, purchases, iap, subscriptions). Also fixes voided-purchases dropping its token on the default path.
  - feat(cli): `list` commands return a consistent JSON envelope `{ <key>, nextPageToken, meta.count, message? }` and print a "more results" footer in human mode. **Breaking:** `reviews`/`iap` `list --json` no longer return a bare array (`jq '.[]'` -> `jq '.reviews[]'`).
  - fix(api): map Google's actual `"package not found"` 404 to `API_APP_NOT_FOUND`, and attach a message + suggestion to previously-unmapped HTTP statuses.
  - feat(core): `formatMoney` honors ISO 4217 minor units (JPY=0, KWD/BHD=3) instead of assuming 2 decimals.
  - feat(cli): `reviews list` gains `hasReply`/`lang` columns, an explicit `[truncated]` marker, and a `--full-text` flag.
  - fix(core): CSV/TSV exports neutralize spreadsheet formula injection (cells leading with `= + - @`).

- Updated dependencies
  - @gpc-cli/api@1.0.43
  - @gpc-cli/core@0.9.69

## 0.9.71

### Patch Changes

- gpc doctor now checks API quota proximity and plugin health

## 0.9.70

### Patch Changes

- Release polish, Fastlane-style changelog fallback, vitals freshness fix
- Updated dependencies
  - @gpc-cli/core@0.9.60
  - @gpc-cli/api@1.0.37

## 0.9.69

### Patch Changes

- SHA-256 image sync, standalone bundle API commands, changesNotSentForReview auto-rescue
- Updated dependencies
  - @gpc-cli/core@0.9.59

## 0.9.68

### Patch Changes

- gpc setup guided wizard, CSV/TSV output formats, --validate-only flag
- Updated dependencies
  - @gpc-cli/core@0.9.58
  - @gpc-cli/config@0.9.15

## 0.9.67

### Patch Changes

- feat(cli,core): v0.9.67 — real-time rollout monitoring with `gpc watch`
- Updated dependencies
  - @gpc-cli/core@0.9.57

## 0.9.66

### Patch Changes

- Developer verification tooling: `gpc verify` (account-aware status), `gpc verify checklist` (readiness walkthrough), `gpc doctor --verify` (signing key audit), `gpc preflight signing` (signing cert consistency).
- Updated dependencies
  - @gpc-cli/core@0.9.56

## 0.9.65

### Patch Changes

- feat(preflight): three new scanner rules for April 2026 Google Play policy batch
  - Contacts broad access: flags READ_CONTACTS / WRITE_CONTACTS (warning). Google now requires the Android Contact Picker.
  - Geofencing foreground service: flags location-type foreground service + background location (warning). Geofencing removed as approved foreground service use case.
  - Health Connect granular permissions: flags READ_ALL_HEALTH_DATA (warning on targetSdk 36+, info otherwise). Android 16 requires per-data-type permissions.

  All three rules suppressible via `.preflightrc.json` (`allowedPermissions` or `disabledRules`). Compliance deadline: May 15, 2026.

  fix(preflight): foreground service type parsing now handles pipe-separated values and hex numeric forms without false positives on substrings.

- Updated dependencies
  - @gpc-cli/core@0.9.55

## 0.9.63

### Patch Changes

- feat(changelog): AI-assisted Play Store translation via `--ai`

  Turns v0.9.62's `[needs translation]` placeholder into real translated release notes. Third release in the changelog-generation series (v0.9.61 → v0.9.64).

  **New:**
  - `gpc changelog generate --target play-store --locales auto --ai` — translate non-source locales via your own LLM key
  - `--provider <anthropic|openai|google>` — choose provider (defaults to first env key detected)
  - `--model <id>` — override the per-provider default model (`claude-sonnet-4-6`, `gpt-4o-mini`, `gemini-2.5-flash`)
  - `--dry-run` — print the prompt that would be sent without calling the LLM or spending tokens
  - `--strict` extends to translation failures — exits 1 if any locale fails in strict mode
  - Gateway-primary routing: if `AI_GATEWAY_API_KEY` is set, requests route via the Vercel AI Gateway (unlocks 20+ providers, aggregate cost in USD reported per run, Vercel dashboard observability). Otherwise falls back to direct `@ai-sdk/anthropic` / `@ai-sdk/openai` / `@ai-sdk/google` SDKs.
  - JSON output gains a top-level `ai` block with `path`, `provider`, `model`, `tokensIn`, `tokensOut`, plus `runId` + `costUsd` on the Gateway path.
  - Structured error-reason classification for failed translations: `rate_limited`, `auth`, `safety_blocked`, `timeout`, `network`, `unknown`. Sensitive error details never surface to JSON output or Play Store draft.
  - Gemini 2.5 models automatically have `thinkingConfig.thinkingBudget: 0` applied so users don't pay for reasoning tokens on a translation task.

  **Architecture:**
  - New `translateBundle(bundle, { translator, strict, onError, onTranslated })` async pass plugs into the v0.9.62 `buildLocaleBundle` output — keeps the bundle-builder sync and pure.
  - New `createTranslator(config)`, `resolveAiConfig(opts)`, `fetchAggregateCost(runId)`, `classifyError(err)`, `formatPathLabel(config)` exports from `@gpc-cli/core`.
  - All four new deps (`ai`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google`) are lazy-loaded — `gpc changelog generate` without `--ai` imports none of them, cold-start budget preserved.

  **Backwards-compatible:** the v0.9.62 `gpc changelog generate --target play-store --locales ... ` flow is unchanged when `--ai` is not passed. `[needs translation]` placeholder wording updated to point at `--ai` instead of referencing "v0.9.63 ships".

  Paves the way for v0.9.64 `--apply` which will write the translated bundle into the next draft release's `recentChanges[]`.

- Updated dependencies
  - @gpc-cli/core@0.9.53

## 0.9.62

### Patch Changes

- Multilingual Play Store release notes. `gpc changelog generate` now emits per-locale "What's new" text via `--target play-store --locales <csv|auto>`. The 500-character Play Store budget is checked per locale, non-source locales get a `[needs translation]` placeholder, and a new `--format prompt` emits a translation-ready LLM prompt — the bridge to opt-in AI translation in v0.9.63 (Vercel AI SDK) and `--apply` into draft releases in v0.9.64.

  **New**
  - feat(cli): `gpc changelog generate --target play-store --locales <csv|auto>` emits per-locale Play Store "What's new" text. Three formats (`md`, `json`, `prompt`) mirror the github target.
  - feat(cli): `--locales auto` reads your live Play Store listing and returns every locale with an existing listing. Explicit CSV (`--locales en-US,fr-FR,de-DE`) stays offline, no API call.
  - feat(core): `PlayStoreRenderer` plugged into the existing `Renderer` interface. New exports: `resolveLocales`, `renderPlayStore`, `buildLocaleBundle`, `PLAY_STORE_LIMIT` (500), plus `LocaleBundle` and `LocaleEntry` types.
  - feat(cli): `--strict` extended in play-store mode — exits 1 if any locale overflows 500 chars. Overflows are collected into a full report, not fail-fast, so CI sees every problem in one run.

  **Docs**
  - docs: new guide page [Multilingual Release Notes](https://yasserstudio.github.io/gpc/guide/multilingual-release-notes).
  - docs: `gpc changelog` reference updated with the `--target` / `--locales` flags and a Play Store target section.

- Updated dependencies
  - @gpc-cli/core@0.9.52

## 0.9.61

### Patch Changes

- Smarter changelog generation. `gpc changelog generate` reads your local git log, clusters related commits, lints subjects against project voice, and emits canonical GitHub Release markdown, JSON, or a paste-ready LLM prompt. Pipe `gpc changelog generate | gh release create vX -F -` to ship a release end-to-end. The existing `gpc changelog` (read-only viewer) is unchanged — `generate` is a new subcommand.
- Updated dependencies
  - @gpc-cli/core@0.9.51
  - @gpc-cli/auth@0.9.14
  - @gpc-cli/config@0.9.14
  - @gpc-cli/api@1.0.36
  - @gpc-cli/plugin-sdk@0.9.10

## 0.9.60

### Patch Changes

- Smarter tab-completion. Bash, zsh, and fish scripts now fill in live values for --profile, --app, and --track at TAB time by consulting your config and the gpc status cache (no API calls, under 150ms cold). Homebrew installs completion files automatically, so brew install yasserstudio/tap/gpc means TAB completion works in a fresh shell with zero setup. Zsh completion upgraded to real \_arguments integration.
- Updated dependencies
  - @gpc-cli/core@0.9.50
  - @gpc-cli/api@1.0.35
  - @gpc-cli/auth@0.9.13
  - @gpc-cli/config@0.9.13
  - @gpc-cli/plugin-sdk@0.9.9

## 0.9.59

### Patch Changes

- Hotfix: `gpc vitals lmk` was 404'ing in v0.9.58 because the metric set name shipped with the wrong identifier (`lowMemoryKillerRateMetricSet`). Google's Play Developer Reporting API actually exposes the resource as `lmkRateMetricSet`, with metrics `userPerceivedLmkRate`, `userPerceivedLmkRate7dUserWeighted`, `userPerceivedLmkRate28dUserWeighted`, `distinctUsers`. The corrected name is now in the type union and the query path. Verified live against a production app.
- Updated dependencies
  - @gpc-cli/core@0.9.49
  - @gpc-cli/api@1.0.34

## 0.9.58

### Patch Changes

- QoL & Discoverability release.

  **Breaking**: `gpc vitals lmk` now returns correct LMK rate metrics (`lmkRate`, `userPerceivedLmkRate`, weighted variants). Before v0.9.58 it returned stuck-background-wakelock data due to a misconfiguration. Expect different values; the old output was mislabeled.

  **New**: shell completion now introspects the live Commander tree — new commands and plugin-registered commands complete automatically. Constrained flag values (options with `.choices()`) now surface via TAB in bash/zsh/fish/powershell.

  **Fixed**: `gpc vitals compare <metric>` and `gpc vitals watch --metric <name>` now accept `wakeup`, `lmk`, `error-count`. `THRESHOLD_CONFIG_KEYS.lmk` corrected from `stuckWakelockRate` to `lmkRate`.

- Updated dependencies
  - @gpc-cli/core@0.9.48
  - @gpc-cli/api@1.0.33

## 0.9.57

### Patch Changes

- API fixes, new endpoints, type completeness
- Updated dependencies
  - @gpc-cli/core@0.9.47
  - @gpc-cli/api@1.0.32

## 0.9.56

### Patch Changes

- 41b9d15: feat(enterprise): publish private apps to Managed Google Play via the Play Custom App Publishing API

  GPC is now the first Android publishing CLI with Managed Google Play support. The previous `gpc enterprise` commands were fiction — they called nonexistent URLs, wrapped a nonexistent list method, and missed the multipart binary upload entirely. This release rewrites the enterprise surface end-to-end.

  **New:**
  - `gpc enterprise publish <bundle> --account <id> --title "<title>"` — one-shot private app publishing in a single CLI call
  - `gpc enterprise create --account <id> --bundle <path> --title "<title>"` — explicit-arg version of publish
  - Repeatable `--org-id` / `--org-name` flags for target enterprise organizations
  - Permanent-private confirmation prompt before create/publish (skip with `--yes`)
  - `gpc doctor` now probes the Play Custom App Publishing API and flags missing permissions or unconfigured APIs
  - New docs guide at `apps/docs/guide/enterprise-publishing.md` — full walkthrough from account setup to CI/CD
  - `HttpClient.uploadCustomApp<T>` — new multipart resumable upload method for the Custom App API (reusable infrastructure)
  - `ResumableUploadOptions.initialMetadata` — new option on the resumable upload helper for APIs that accept metadata in the session-initiation POST

  **Fixed:**
  - `gpc enterprise` entirely rewritten to call the correct Google API URL (`/accounts/{id}/customApps` via the upload endpoint, was `/organizations/{id}/apps` against a non-upload URL)
  - `gpc enterprise create` now actually uploads the bundle binary (the previous implementation just posted JSON metadata with no file, which would have failed against the real API)
  - `gpc enterprise` docs corrected: `--account` is the developer account ID from your Play Console URL, not a Google Workspace or Cloud Identity organization ID

  **Removed:**
  - `gpc enterprise list` — Google's Play Custom App Publishing API has no list method. Use `gpc apps list` instead; private apps appear in your regular developer account.
  - `listEnterpriseApps` export from `@gpc-cli/core`
  - `CustomAppsListResponse` export from `@gpc-cli/api`

  **Deprecated:**
  - `gpc enterprise --org` — renamed to `--account`. `--org` still works in v0.9.56 with a deprecation warning, will be removed in a future version.

- Updated dependencies [41b9d15]
  - @gpc-cli/api@1.0.31
  - @gpc-cli/core@0.9.46

## 0.9.55

### Patch Changes

- 0a728e4: API freshness audit (synced with Jan 2026 Google Play API release notes) and a multi-profile CLI fix.
  - fix(api): correct `offerPhase` shape — union object on `SubscriptionPurchaseLineItem`, not a string, and not on the V2 root
  - feat(api): type `revokeSubscriptionV2` request body with `revocationContext` union (`fullRefund`, `proratedRefund`, `itemBasedRefund`)
  - feat(api): type `acknowledgeSubscription` body with optional `externalAccountId`
  - docs(api): clarify `subscriptionsv2.defer` add-ons behavior
  - fix(cli): `--profile` / `-p` global flag now actually switches profiles. Previously silently ignored — all commands used the default profile

- Updated dependencies [0a728e4]
  - @gpc-cli/api@1.0.30
  - @gpc-cli/core@0.9.45
  - @gpc-cli/auth@0.9.12
  - @gpc-cli/config@0.9.12
  - @gpc-cli/plugin-sdk@0.9.8

## 0.9.54

### Patch Changes

- 015ae92: API audit fixes, 16KB preflight scanner, OTP batch operations, system APKs resource.

  **Bug fixes:**
  - OTP offer URLs now use correct `/purchaseOptions/{id}/offers/` path
  - `onetimeproducts.create` uses PATCH + `allowMissing` (official API has no POST create)
  - Removed phantom endpoints (`refundSubscriptionV2`, `users.get`, standalone `purchaseOptions`)
  - `getUser` now paginates all pages instead of only checking first page
  - Manifest parser extracts compiled primitive values for robustness
  - AAB reader .so header extraction destroys stream early instead of decompressing full files

  **New preflight rules:**
  - 16KB page size alignment scanner (ELF LOAD segment check, `pageSizeCompat` severity adjustment)
  - Exported-without-permission scanner for components with `exported=true` but no `android:permission`

  **New API methods:**
  - OTP offer batch operations: `cancelOffer`, `batchGetOffers`, `batchUpdateOffers`, `batchUpdateOfferStates`, `batchDeleteOffers`
  - OTP purchase option batch operations: `batchDeletePurchaseOptions`, `batchUpdatePurchaseOptionStates`
  - Subscription offers `batch-get` and `batch-update-states` CLI commands
  - `edits.testers.patch` and `inappproducts.patch` for partial updates
  - `systemApks` resource: `create`, `list`, `get`, `download`

- Updated dependencies [015ae92]
  - @gpc-cli/api@1.0.29
  - @gpc-cli/core@0.9.44

## 0.9.52

### Patch Changes

- fix: skip edits.validate for rejected apps, publish dry-run params, importTestersFromCsv commitOptions, expansion upload validation
- Updated dependencies
  - @gpc-cli/api@1.0.28
  - @gpc-cli/core@0.9.43

## 0.9.51

### Patch Changes

- API completeness: missing Google Play API parameters, new CLI flags, expansion files resource
- Updated dependencies
  - @gpc-cli/api@1.0.27
  - @gpc-cli/core@0.9.42

## 0.9.50

### Patch Changes

- Security hardening, supply chain protection, gpc docs expanded to 58 topics
- Updated dependencies
  - @gpc-cli/core@0.9.41

## 0.9.49

### Patch Changes

- Developer verification awareness — gpc verify command, doctor deadline check, status note, preflight reminder

## 0.9.48

### Patch Changes

- Onboarding polish, safety confirmations, pager for long lists

## 0.9.47

### Patch Changes

- API completeness, RTDN, rate limiter rewrite, bug fixes
- Updated dependencies
  - @gpc-cli/api@1.0.26
  - @gpc-cli/core@0.9.40

## 0.9.46

### Patch Changes

- Deep code review, error handling overhaul, doctor enhancements, 7 new API endpoints
- Updated dependencies
  - @gpc-cli/api@1.0.25
  - @gpc-cli/core@0.9.39
  - @gpc-cli/config@0.9.11
  - @gpc-cli/auth@0.9.11

## 0.9.45

### Patch Changes

- Code review fixes, API catch-up (5 new endpoints → 192 total), deprecation roadmap doc.
- Updated dependencies
  - @gpc-cli/api@1.0.24
  - @gpc-cli/config@0.9.10
  - @gpc-cli/core@0.9.38

## 0.9.44

### Patch Changes

- feat: gpc changelog command + fix: preflight graceful fallback on large AABs
- Updated dependencies
  - @gpc-cli/core@0.9.37

## 0.9.43

### Patch Changes

- Updated dependencies
  - @gpc-cli/api@1.0.23
  - @gpc-cli/core@0.9.36

## 0.9.42

### Patch Changes

- Updated dependencies
  - @gpc-cli/api@1.0.22
  - @gpc-cli/core@0.9.35

## 0.9.41

### Patch Changes

- Bug fixes and code quality improvements.
  - fix: `gpc vitals lmk` and `gpc vitals memory` — 400 INVALID_ARGUMENT (wrong metric field names)
  - fix: `gpc releases notes get` — fallback for completed releases that don't return notes
  - fix: `gpc subscriptions list` — show "No subscriptions found." when empty
  - fix: `console.warn` in core replaced with `process.emitWarning`
  - refactor: extracted `resolvePackageName` and `getClient` to shared utility (-183 lines)

- Updated dependencies
  - @gpc-cli/core@0.9.34

## 0.9.40

### Patch Changes

- Bug fixes from v0.9.39 live testing.
  - fix: `gpc init --ci-template` renamed from `--ci` to avoid collision with global `--ci` flag
  - fix: `gpc feedback --print` showed `[object Object]` for audit log args
  - fix: `gpc releases promote --notes` + `--copy-notes-from` accepted silently instead of exiting 2

## 0.9.39

### Patch Changes

- Preflight compliance scanner, new commands, status improvements, and bug fixes.
  - `gpc preflight` — scan your AAB against Google Play policies before uploading (9 scanners, offline)
  - `gpc init` — scaffold project config, metadata directory, and CI templates
  - `gpc diff` — read-only preview of release state and pending changes
  - `gpc releases count` — aggregate release stats per track
  - `--copy-notes-from` on `gpc releases upload` and `gpc releases promote`
  - `gpc status --review-days` — configurable reviews window
  - `gpc status --threshold` — one-off threshold overrides from CLI
  - `gpc status --watch` elapsed time footer with live countdown
  - `gpc feedback` enhanced with audit log context and `--print` flag
  - `gpc releases promote` auto-retries on 409 Conflict
  - fix: `gpc diff --from/--to` type mismatch
  - fix: `--review-days` validation

- Updated dependencies
  - @gpc-cli/core@0.9.33

## 0.9.38

### Patch Changes

- Resumable uploads, Google best practices compliance, bug fixes
- Updated dependencies
  - @gpc-cli/core@0.9.32
  - @gpc-cli/api@1.0.21

## 0.9.37

### Patch Changes

- fix: security and code quality improvements
  - fix(cli): replace execSync shell interpolation with spawnSync array args in `gpc plugins install/uninstall` — eliminates command injection risk when plugin names contain shell metacharacters
  - fix(api): rename internal `ApiError` class to `PlayApiError` to eliminate naming collision with `@gpc-cli/core`'s `ApiError` — no behavioral change, single import site updated
  - fix(core): replace `process.exit(2)` with a thrown error in `runWatchLoop()` validation — core packages should not call `process.exit` directly
  - fix(cli): change `workspace:^` to `workspace:*` for `@gpc-cli/auth` dependency — consistent with all other workspace packages

- Updated dependencies
  - @gpc-cli/core@0.9.31
  - @gpc-cli/api@1.0.20

## 0.9.36

### Patch Changes

- eb379cf: fix: v0.9.36 — bug fixes, security hardening, and regression tests
  - fix(core): `gpc vitals lmk` — correct metric names to `stuckBackgroundWakelockRate7dUserWeighted` and `stuckBackgroundWakelockRate28dUserWeighted`; base metric rejected by API with 400 INVALID_ARGUMENT (Bug H)
  - fix(cli): `gpc quickstart` — remove `--quiet` from doctor subprocess args; Commander treated it as unknown subcommand option causing exit 1 even when all checks passed (Bug M)
  - fix(cli): `gpc quota usage` — use same human-friendly table format as `quota status`; `topCommands` no longer shows `[object Object]` (Bug O)
  - fix(core): `sendNotification` — replace `execSync` shell string with `execFile` array args on all platforms; eliminates shell injection via notification title/body (Bug N)
  - refactor(cli): extract shared `printQuotaTable()` helper in quota.ts — eliminates duplicate implementation between `quota status` and `quota usage`
  - test: add regression tests for bugs H (vitals lmk metrics), M (quickstart spawn args), N (sendNotification execFile), O (quota usage format) — 13 new tests

- Updated dependencies [eb379cf]
  - @gpc-cli/core@0.9.30

## 0.9.35

### Patch Changes

- v0.9.35 — The Big One: Full Pre-1.0 Feature Release

  Bug fixes: version reporting (Bug J), stale edit session auto-retry (Bug I), vitals lmk metrics (Bug H), Windows installer (Bug K), docs flags (Bug L), validate color output.

  Terminal UX: dynamic table width, numeric right-alignment, bold headers, spinner on status.

  Onboarding: gpc auth login interactive wizard, gpc quickstart guided setup, gpc auth setup-gcp, destructive command confirmations, pager for long lists.

  Listing text: gpc listings lint/analyze (local lint + remote analysis), push preflight gate, enhanced diff with word-level inline changes.

  New commands: gpc grants, gpc reviews analyze (local NLP sentiment), gpc vitals compare-versions, gpc vitals watch --auto-halt-rollout, gpc train (staged rollout pipeline), gpc quota, gpc subscriptions analytics, gpc games (Play Games Services), gpc enterprise (Managed Google Play).

  API additions: orders.get/batchGet, grants CRUD, refundSubscriptionV2, batchMigratePrices, GamesApiClient, EnterpriseApiClient.

- Updated dependencies
  - @gpc-cli/core@0.9.29
  - @gpc-cli/api@1.0.19

## 0.9.34

### Patch Changes

- Color output, onboarding foundations, bug fixes, and four new commands.

  **Bug Fixes**
  - `gpc iap batch-get` — replaced 403 crash with a deprecation notice; Google permanently blocked this endpoint. Use `gpc iap get <sku>` or `gpc iap list` instead
  - `gpc migrate fastlane` — warns and aborts when `.gpcrc.json` already exists; pass `--yes` to overwrite

  **Color Output**
  - `✓` green, `✗` red, `⚠` yellow across doctor, vitals, status, and validate
  - Track status colors: `inProgress` green, `halted` red, `draft` dim
  - Diff coloring: additions green, removals red in listings diff and releases diff
  - `NO_COLOR` / `FORCE_COLOR` environment variable support; `--no-color` now also sets `NO_COLOR=1`

  **Onboarding**
  - First-run banner: any command prints `✦ First time? Run gpc config init to get set up.` when no config is found
  - Auth errors (403/401) now append `→ Run gpc doctor to diagnose your credentials.`
  - `gpc config init` automatically runs `gpc doctor` inline on completion
  - `gpc doctor` success now prints `✓ Ready. Try: gpc status`

  **New Commands**
  - `gpc reviews reply <review-id> --text "..."` — reply to a user review from the terminal; shows character count on success
  - `gpc anomalies list` — surface automatic quality spikes from the Play Developer Reporting API
  - `gpc vitals wakeup` — query excessive wake-up rate (battery drain signal)
  - `gpc vitals lmk` — query Low Memory Killer events (memory pressure signal)

## 0.9.33

### Patch Changes

- Bug fixes and branding update: fix gpc version --json, fix GPC_DEBUG argv mutation, warn on --vitals-gate with --dry-run, update product name to GPC — Google Play Console CLI
- Updated dependencies
  - @gpc-cli/core@0.9.28
  - @gpc-cli/api@1.0.18
  - @gpc-cli/auth@0.9.10
  - @gpc-cli/config@0.9.9
  - @gpc-cli/plugin-sdk@0.9.7

## 0.9.32

### Patch Changes

- fix(update): Homebrew install correctly detected when running as compiled binary
  fix(releases): gpc releases notes set immediately shows redirect regardless of args
  feat(releases): live upload progress bar during AAB upload
  feat(releases): gpc releases notes get reads notes per track and language
  feat(releases): --vitals-gate on rollout increase halts if crash rate exceeds threshold
  feat(cli): Did you mean? suggestions for mistyped commands
  feat(cli): gpc version --json outputs structured version and install info
  feat(cli): gpc cache manages status, token, and update-check cache
  feat(cli): gpc auth token prints current access token
  feat(cli): gpc feedback opens pre-filled GitHub issue with diagnostics
  feat(config): GPC_DEBUG and GPC_NO_COLOR environment variables
  feat(validate): release notes exceeding 500 chars trigger a warning
  fix(status): --format summary shows no vitals / no reviews when data absent
  fix(update): --check always shows detected install method
  fix(releases): upload rejects non-.aab/.apk files before any API call
- Updated dependencies
  - @gpc-cli/core@0.9.27

## 0.9.31

### Patch Changes

- feat(update): live download progress for binary installs — shows MB downloaded and percentage
  fix(update): silence npm/brew stdout in JSON mode so --output json stays parseable
  fix(update): skip passive update check when running gpc update (avoids redundant network request)

## 0.9.30

### Patch Changes

- feat(update): gpc update self-updates via npm, Homebrew, or in-place binary replace
  feat(update): --check flag checks for updates without installing (exits 0 always)
  feat(update): detects install method automatically (npm / Homebrew / binary)
  feat(update): verifies SHA-256 checksum for binary downloads
  fix(update-check): notification now shows "Run: gpc update" for all install methods

## 0.9.29

### Patch Changes

- fix(releases): validate --rollout on promote and rollout increase; guard same-track promote
  fix(releases): notes set now exits with helpful error instead of silently succeeding
  fix(releases): upload and publish check file exists before resolving auth
  fix(releases): status shows rollout as "10%" not "0.1"
  fix(releases): status sorts production before internal by default
  fix(releases): rollout increase dry-run shows "25%" not "25" in details
  fix(releases): upload spinner shows filename and file size
  fix(status): --sections filter now applies to cached data (closes bug #9b)
  fix(status): --days validates positive integer before API calls
  fix(status): --watch warns when combined with --since-last (ignored in watch mode)
  fix(status): --since-last diff header uses relative time ("5h ago") not locale clock string
  fix(status): header timestamps use relative time ("5 min ago", "2h ago")
  fix(audit): list and search show human-readable timestamps in table output
  feat(docs): gpc docs [topic] routes to specific page; --list shows available topics
- Updated dependencies
  - @gpc-cli/core@0.9.26

## 0.9.28

### Patch Changes

- fix(audit): gpc audit clear --dry-run now correctly previews without deleting

  The global --dry-run option on the root program was consumed before the audit clear subcommand action ran, making options.dryRun undefined in the action. Entries were deleted even when --dry-run was passed. Now uses isDryRun(cmd) to read from the root program opts, consistent with how other commands handle global flags.

## 0.9.27

### Patch Changes

- fix(status): --sections filter now hides excluded sections from table and JSON output

  Previously, --sections vitals validated and skipped the API calls for excluded sections but still rendered all three sections (RELEASES, VITALS, REVIEWS) in the output. The AppStatus object now carries the active sections list, and both formatStatusTable and the JSON renderer respect it.

  JSON output for --sections vitals omits the releases and reviews keys entirely.

- Updated dependencies
  - @gpc-cli/core@0.9.25

## 0.9.26

### Patch Changes

- feat: `gpc status` v0.9.26 improvements — 8 quality-of-life enhancements
  - fix: unknown vitals/reviews show `—` instead of `?`/`n/a`; render "No vitals data available" / "No reviews in this period" when all values are absent
  - feat: trend arrows ↑↓ on vitals — two-period comparison shows whether crash/ANR rates are improving or worsening vs the prior window
  - feat: `--watch [N]` — proper polling loop with ANSI terminal clear, SIGINT/SIGTERM cleanup, 1s sleep ticks, min 10s interval, default 30s
  - feat: `--format summary` — one-liner output (`com.example.app · v142 internal · crashes 1.20% ↓ ✓ · avg 4.1★`) for shell prompts and post-deploy hooks
  - feat: `--sections <list>` — skip API calls for excluded sections (e.g. `--sections vitals` skips releases and reviews fetches)
  - feat: `--since-last` — diff mode: compares current fetch against last cached status, shows version/crash/ANR/rating deltas
  - feat: `--all-apps` — run status for all configured app profiles sequentially (max 5 apps)
  - feat: `--notify` — desktop notification on threshold breach/clear (macOS, Linux, Windows); skipped in CI; only fires on state change

- Updated dependencies
  - @gpc-cli/core@0.9.24

## 0.9.25

### Patch Changes

- fix: `gpc publish` / `gpc releases upload` always failed — Google Play API returns `Bundle` directly, not `{ bundle: Bundle }`; client was reading `data.bundle` (always `undefined`)
- fix: `gpc doctor --json` always output human-readable text — global `-j, --json` consumed at root program level before subcommand action ran; now reads `cmd.parent?.opts()`
- fix: `gpc status --days N` / `gpc vitals compare --days N` wrong date window — Commander passes option default as radix to `parseInt`; fixed with `(v) => parseInt(v, 10)`
- fix: `gpc validate` table output showed raw JSON for checks — flatten `checks[]` to rows with check/passed/message columns
- fix: `--output junit` testcase name used `-` sentinel — loop now skips `""` and `"-"`, falls through to `track`, `versionCode`, etc.
- Updated dependencies
  - @gpc-cli/core@0.9.23
  - @gpc-cli/api@1.0.17

## 0.9.24

### Patch Changes

- feat: `gpc status` — unified health snapshot (releases + vitals + reviews), 1-hour cache, `--cached` / `--refresh` / `--days`, exit code 6 on threshold breach
- feat: `gpc config init` wizard — auth method selection, SA file validation, post-init summary
- feat: `gpc migrate fastlane --dry-run` — preview without writing files; conflict detection before overwriting `.gpcrc.json`
- fix: migrate rollout mapping — `supply(rollout: "0.1")` → `gpc releases upload --rollout 10`
- fix: `gpc publish` rollout guard — rejects values outside 1–100 with exit code 2
- fix: `gpc doctor` package name format validation
- Updated dependencies
  - @gpc-cli/core@0.9.22

## 0.9.23

### Patch Changes

- feat: `gpc bundle analyze` and `gpc bundle compare` — AAB/APK size breakdown with `--threshold` CI gate
- fix: `gpc vitals compare` date overlap — non-overlapping ranges prevent 400 API errors
- feat: `--dry-run` on `tracks create`, `tracks update`, `device-tiers create`, `internal-sharing upload`
- fix: exit code consistency — data-safety and reports unsupported ops now exit 2
- Updated dependencies
  - @gpc-cli/core@0.9.21

## 0.9.22

### Patch Changes

- feat: table flattening audit, audit log querying, persistent vitals thresholds, batch IAP CLI, vitals end-date fix
- Updated dependencies
  - @gpc-cli/core@0.9.20

## 0.9.21

### Patch Changes

- fix: vitals query errors, reports GCS limitation, table formatting, JUnit names
- Updated dependencies
  - @gpc-cli/core@0.9.19

## 0.9.20

### Patch Changes

- fix: vitals API endpoints, upload timeout auto-scaling, empty output messages, table formatting, HTML error sanitization
- Updated dependencies
  - @gpc-cli/api@1.0.16
  - @gpc-cli/core@0.9.18

## 0.9.19

### Patch Changes

- fix: OTP update regionsVersion + updateMask, table cell truncation, flatten list output, readJsonFile helper, releases diff, subscriptions diff, otp diff
- Updated dependencies
  - @gpc-cli/api@1.0.15
  - @gpc-cli/core@0.9.17

## 0.9.18

### Patch Changes

- Fix regionsVersion query param on subscription update, fix table [object Object] display
- Updated dependencies
  - @gpc-cli/api@1.0.14
  - @gpc-cli/core@0.9.16

## 0.9.17

### Patch Changes

- 577b462: Fix subscriptions create/update validation, add regionsVersion query param, and improve empty output messages
- Updated dependencies [577b462]
  - @gpc-cli/api@1.0.13
  - @gpc-cli/core@0.9.15

## 0.9.15

### Patch Changes

- fix: resolve 5 bugs found during live testing
  - Fix --output flag ignored (table/yaml/markdown/junit formats now work)
  - Fix recovery list using POST instead of GET, add --version-code filter
  - Fix iap list/get using deprecated inappproducts API (now uses oneTimeProducts)
  - Fix vitals errors/anomalies missing OAuth scope (playdeveloperreporting)
  - Fix data-safety get/update incorrectly using edits workflow
  - Add missing query params for subscriptions and inappproducts create/update

- Updated dependencies
  - @gpc-cli/core@0.9.13
  - @gpc-cli/api@1.0.12
  - @gpc-cli/auth@0.9.9

## 0.9.14

### Patch Changes

- fix: correct API endpoint paths for subscriptions and convertRegionPrices
  - Remove incorrect `/monetization/` segment from all subscription API paths (list, get, create, update, delete, basePlans, offers)
  - Fix convertRegionPrices path from `/monetization/convertRegionPrices` to `/pricing:convertRegionPrices`
  - Add troubleshooting docs for enabling the Play Developer Reporting API for vitals commands

- Updated dependencies
  - @gpc-cli/api@1.0.11
  - @gpc-cli/core@0.9.12

## 0.9.13

### Patch Changes

- 9f65b88: Add gpc install-skills command — interactive wizard for installing agent skills

## 0.9.12

### Patch Changes

- fda9c08: Pre-1.0 hardening: input validation, security review, expanded test coverage, performance benchmarks, license compliance, docs polish
- Updated dependencies [fda9c08]
  - @gpc-cli/core@0.9.11
  - @gpc-cli/api@1.0.10
  - @gpc-cli/auth@0.9.8
  - @gpc-cli/config@0.9.8
  - @gpc-cli/plugin-sdk@0.9.6

## 0.9.11

### Patch Changes

- 191c439: Hide internal pagination options from help output, add service account file, key permissions, and profile validation checks to `gpc doctor`

## 0.9.10

### Patch Changes

- fix: add missing error suggestions and enhance gpc doctor
  - Added suggestions to 3 API error fallbacks (null-byte path, network retry, upload retry)
  - Clarified help text for internal-sharing, generated-apks, external-transactions
  - Enhanced gpc doctor from 4 to 8 checks: config/cache dir permissions, proxy validation, CA cert, DNS resolution
  - Added --json output mode and severity levels (pass/fail/warn/info) to gpc doctor

- Updated dependencies
  - @gpc-cli/api@1.0.9
  - @gpc-cli/core@0.9.10

## 0.9.9

### Patch Changes

- a87f244: v0.9.9 — Final pre-launch release with full API coverage, CLI polish, and migration tooling.

  New: track CRUD, externally hosted APKs, purchase options, IAP batch sync,
  JUnit XML output, progress spinners, bulk image export, Fastlane migration wizard,
  full shell completion, --ci mode, --json shorthand, typo suggestions.
  932 tests passing.

- Updated dependencies [a87f244]
  - @gpc-cli/api@1.0.8
  - @gpc-cli/config@0.9.7
  - @gpc-cli/core@0.9.9

## 0.9.8

### Patch Changes

- be026d0: Complete API coverage: device tiers, internal app sharing, generated APKs, one-time products, app recovery create + targeting. Pagination on all list commands, dry-run on apps update, requireConfirm bug fix.
- Updated dependencies [be026d0]
  - @gpc-cli/core@0.9.8
  - @gpc-cli/api@1.0.7

## 0.9.7

### Patch Changes

- c27752c: New API coverage (recovery, data safety, external transactions), DX improvements (--sort, --notify, git-based release notes, fish/PowerShell completions), typed error audit, and SDK READMEs.
- Updated dependencies [c27752c]
  - @gpc-cli/core@0.9.7
  - @gpc-cli/api@1.0.6
  - @gpc-cli/auth@0.9.7
  - @gpc-cli/config@0.9.6

## 0.9.6

### Patch Changes

- Enhanced dry-run for releases, auto-update checker, and 88 new edge case tests
- Updated dependencies
  - @gpc-cli/core@0.9.6
  - @gpc-cli/api@1.0.5
  - @gpc-cli/auth@0.9.6

## 0.9.5

### Patch Changes

- Security hardening, input validation, and bug fixes across all packages
- Updated dependencies
  - @gpc-cli/config@0.9.5
  - @gpc-cli/core@0.9.5
  - @gpc-cli/auth@0.9.5
  - @gpc-cli/api@1.0.4
  - @gpc-cli/plugin-sdk@0.9.5

## 0.9.4

### Minor Changes

- Align package version with umbrella release v0.9.4
- All packages (except @gpc-cli/api) now share the 0.9.x version series

## 0.1.4

### Patch Changes

- Updated dependencies [b46f1d1]
- Updated dependencies [74636b6]
- Updated dependencies [71d71ef]
  - @gpc-cli/config@0.1.3
  - @gpc-cli/api@1.0.3
  - @gpc-cli/auth@0.1.3
  - @gpc-cli/core@0.1.3

## 0.1.3

### Patch Changes

- 0a55387: Add README files for all npm packages
- Updated dependencies [0a55387]
  - @gpc-cli/core@0.1.2
  - @gpc-cli/api@1.0.2
  - @gpc-cli/auth@0.1.2
  - @gpc-cli/config@0.1.2
  - @gpc-cli/plugin-sdk@0.1.2

## 0.1.2

### Patch Changes

- 5504b8e: Add publishConfig with public access for npm publishing
- Updated dependencies [5504b8e]
  - @gpc-cli/core@0.1.1
  - @gpc-cli/api@1.0.1
  - @gpc-cli/auth@0.1.1
  - @gpc-cli/config@0.1.1
  - @gpc-cli/plugin-sdk@0.1.1

## 0.1.1

### Patch Changes

- aaf72e7: First npm publish under @gpc-cli scope

## 0.1.0

### Minor Changes

- 8e5c6be: Phase 9 — Production hardening
  - Lazy command loading via dynamic import (faster cold start)
  - Global `--dry-run` flag on all 30+ write operations
  - Unified error hierarchy: ApiError and AuthError now have exitCode and toJSON()
  - Proxy support via `HTTPS_PROXY` / `HTTP_PROXY` with undici ProxyAgent
  - Custom CA certificate support via `GPC_CA_CERT`
  - 368 total tests across 7 packages

### Patch Changes

- Updated dependencies [8e5c6be]
  - @gpc-cli/api@1.0.0
  - @gpc-cli/auth@0.1.0
  - @gpc-cli/core@0.1.0
  - @gpc-cli/config@0.1.0
  - @gpc-cli/plugin-sdk@0.1.0
