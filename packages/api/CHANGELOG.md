# @gpc-cli/api

## 1.3.1

### Patch Changes

- 17b8e04: `DeveloperLevelPermission` gains Google's `CAN_VIEW_CONNECTED_APPS_GLOBAL` and `CAN_EDIT_CONNECTED_APPS_GLOBAL`, so `gpc users invite|update --role` docs can list them. The users docs and examples now use `CAN_VIEW_NON_FINANCIAL_DATA_GLOBAL` instead of `CAN_SEE_ALL_APPS`, which Google has deprecated.
- ebb885c: New experimental `gpc purchases subscription schedule-transition` moves a subscriber to the base plan's transition target at a renewal, for example from a student plan to the standard plan. `--mode tentative|definite` is required (a definite transition can never be cancelled), and the time is `--effective-after <rfc3339>` or `--in-days <n>`, 30 to 397 days ahead. GPC reads the purchase first and stops if the base plan has no transition target or a transition is already scheduled or completed (new `TRANSITION_*` error codes); non-interactive runs need `--yes`. `subscription get` shows the transition in `planTransition`, `transitionAt` and `transitionPrice` rows, including a target that is not scheduled yet. New guide: Plan transitions. Not yet run against a real transition-enabled purchase.

## 1.3.0

### Minor Changes

- f9f7a49: Accepted retention offers: `rtdn decode` names notification type 21 `SUBSCRIPTION_PLAN_TRANSITION_UPDATED` (a plan transition was updated, for example when a subscriber accepts a retention offer) and, in table output, points at `gpc purchases subscription get`. That command's table now shows a `planTransition` row (state, target offer, expected time). API types add `PlanTransitionDetails`, `TransitionInfo` and `TransitionState` under `autoRenewingPlan`.
- 9d1f124: Per-user retention offers: new `gpc purchases subscription target-offer <token> --offer <id>` and `untarget-offer` target or remove a `retentionPerUserRule` offer for one subscriber (Google's `activateOfferTargeting` / `deactivateOfferTargeting`). Google's documented failures map to `OFFER_NOT_PER_USER`, `OFFER_NEVER_ACTIVATED` and `SUBSCRIPTION_EXPIRED` with Google's text kept in `details`. `purchases subscription get` lists targeted offers, and the API types include `developerTargetedOffers`.
- 95653f2: Retention offers: `offers create` and `offers update` check a retention offer file against Google's retention rules before calling the API and list every problem at once (`RETENTION_OFFER_INVALID`, exit 2). New `gpc subscriptions offers template retention [--per-user]` prints a starting file. API types cover `retentionRule`, `retentionPerUserRule`, `startTime` and `endTime`.
- ba22105: `purchases subscription cancel-v2` and `revoke` accept `--etag`: Google applies the request only if the subscription has not changed since you read the etag with `subscription get`. A mismatch fails with `SUBSCRIPTION_ETAG_MISMATCH` (exit 4); a blank `--etag` fails with `SUBSCRIPTION_ETAG_BLANK` (exit 2) rather than dropping the guard. Without the flag, no etag is sent. The `cancel-v2` docs now list Google's real cancellation types (`USER_REQUESTED_STOP_RENEWALS`, `DEVELOPER_REQUESTED_STOP_PAYMENTS`). API types: optional `etag` on the cancel and revoke contexts.

## 1.2.0

### Minor Changes

- 190d33f: Typed Google's new `eligibleForStreamingServiceTaxRate` tax field (US only). Subscriptions and managed products get a typed `RegionalTaxRateInfo` for `taxRateInfoByRegionCode`. One-time products get `regionalTaxConfigs` (`RegionalTaxConfig[]`), the field Google's schema actually defines for them. The old one-time product `taxRateInfoByRegionCode` is not in Google's schema and is now marked deprecated.

## 1.1.4

### Patch Changes

- Aligned with Google Play Developer API revision 20260924 (new fields only; no new endpoints). External transactions accept `externalContentLinkDetails` for Google's US external content links program, and one-time product offers accept `gameRewardOffer` for Play Games Rewards. Both already passed through `--file` unchanged, so they are now typed and documented, and the docs note the program's reporting deadlines. The SDK's `OneTimeOffer` type now matches Google's schema: `regionalPricingAndAvailabilityConfigs` is a list of `{ regionCode, availability, relativeDiscount | absoluteDiscount | noOverride }`, `preOrderOffer`/`discountedOffer` are typed, and the fields Google never accepted (`regionalConfigs`, `otherRegionsConfig`) are removed. `OneTimeProductPurchaseOption.regionalPricingAndAvailabilityConfigs` is likewise typed as the list Google returns (`{ regionCode, availability, price }`), not an object keyed by region. That is a type-level breaking change for SDK users only; CLI behavior is unchanged. The one-time product offer docs had described a subscription-style payload that Google rejects and now show the real one.

## 1.1.3

### Patch Changes

- 0475150: Default users.list requests to pageSize=-1, as required by Google Play, fixing INVALID_ARGUMENT errors in users list and users get.
- 4e7b840: The users client always sends `pageSize=-1`, the only value Google accepts, and ignores a caller-supplied page size (now deprecated) instead of sending a request Google rejects.

## 1.1.2

### Patch Changes

- 761b5b0: Add Play Developer Reporting's anonymous RSS plus swap and bitmap memory usage metric sets, exposed as `gpc vitals memory-rss` and `gpc vitals memory-bitmap`.

## 1.1.1

### Patch Changes

- Add `gpc app-signing enroll` and `gpc app-signing rotate` for Play App Signing with a self-hosted Google Cloud KMS key (androidpublisher discovery rev 20260826).

  The new `appsigning` resource was missing from the client entirely. `client.appSigning.enroll()` and `client.appSigning.rotateKey()` now cover `appSigning:enrollApp` and `appSigning:rotateAppSigningKey`, with types built directly from the discovery doc: the `enrollNewApp` / `enrollExistingApp` oneof, `CloudKmsKey`, `CloudKmsKeyAndCert`, `RotatedCloudKmsKey`, `CertificateHashes`, and the `KeyRotationReason` enum.

  This is an advanced, enterprise-only API. Standard Play App Signing enrollment with Google-generated or Google-managed keys cannot be done through the API at all — it is a Play Console operation. Google's warning is carried verbatim-ish in the types, the client interface, the docs page, and the CLI itself: both subcommands print a prominent warning and require confirmation (skip with the global `--yes`) before anything is sent. Certificate and lineage files are read from disk and base64-encoded for the API's `bytes` fields, and an unusable `--reason` (including Google's forbidden `KEY_ROTATION_REASON_UNSPECIFIED`) is rejected as a usage error before the request goes out.

- Report a clear error when Play Games icon upload hits a retired endpoint. Google removed the `imageConfigurations` resource from the Games Configuration API's published discovery document (revision 20260820); only `achievementConfigurations` and `leaderboardConfigurations` remain. `gpc games achievements set-icon` and `gpc games leaderboards set-icon` still call the upload route, so nothing changes while Google keeps serving it, but a 404 (or any other non-2xx that comes back as a route-not-found page) is now mapped to `API_ENDPOINT_RETIRED` with a message naming the removed resource and a suggestion pointing at Play Console under Grow > Play Games Services > Setup and management.

  Every other `games` command is unaffected. `create`, `update`, `delete`, `diff`, `push`, and `pull` never touch that endpoint, so directory sync keeps working in full.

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

## 1.1.0

### Minor Changes

- bdd3a15: Wire plugin command-error and HTTP lifecycle hooks into the production CLI, include resolved non-secret options and positional arguments in command events, let plugin authors mark custom command fields as sensitive, and redact credential-bearing request, command, and webhook metadata before observers receive it.

### Patch Changes

- 5baf180: Stop reporting incomplete Play Console "App content" declarations as a service account permission failure (GH #101).

  Play returns a plain 403 when a declaration is incomplete, and its text often contains the word "permissions" — the Foreground Service gate reads "...uses any Foreground Service permissions". GPC matched a bare `permission` substring, so it replaced Google's explanation with "The service account does not have permission for this operation" and pointed at Users and permissions in the Console. The credentials were never the problem, and no permission change could fix it.

  These 403s now return a new `API_DECLARATION_REQUIRED` code that quotes Google's own message verbatim and points at Policy → App content. The insufficient-permissions branch now matches explicit denial phrasing only, so OAuth scope failures also keep their original message instead of being reported as a Play Console permission problem. Genuine permission denials are unchanged.

## 1.0.47

### Patch Changes

- Live Google Cloud Storage report download. `gpc reports list`, `gpc reports download stats`, and `gpc reports download financial` now fetch Play bulk-report CSVs directly from the account's GCS bucket (`pubsite_prod_<developerId>`) instead of erroring as unavailable. Discovery-first design: list a prefix, filter by month with digit-boundary matching, download, then gunzip and decode UTF-16 to clean UTF-8 CSV. Financial ZIP archives are unwrapped automatically (single CSV) or saved whole / inlined via `--json`. New flags: `--bucket`, `--dimension`, plus `reports.bucket` config and `GPC_REPORTS_BUCKET` env. `gpc doctor` gains a reports-bucket access probe and `gpc auth clear-cache` clears cached tokens without touching credentials.

  Least-privilege auth: the `devstorage.read_only` scope is requested only by the reports path (and the doctor probe), never by other commands; the token cache now keys tokens by scope so differently-scoped tokens cannot serve each other.

  Breaking (SDK surface only, CLI unaffected): `@gpc-cli/api` removes the non-functional `client.reports.list` endpoint and the `ReportBucket`/`ReportsListResponse` types (the Publisher API never served bulk reports); `@gpc-cli/core` replaces `downloadReport` with `downloadStatsReport`/`downloadFinancialReport` and changes the `listReports` signature to the GCS-backed form.

  Setup note: Play does not grant a service account access to the reports bucket automatically. Enable "View app information and download bulk reports (read-only)" for the service account in Play Console -> Users and permissions, and set `developerId` (or `reports.bucket`) so the bucket can be derived.

- Updated dependencies
  - @gpc-cli/auth@0.9.17

## 1.0.44

### Patch Changes

- Fix the remaining `npm install` failure: `@gpc-cli/api` leaked `workspace:*` in its `peerDependencies`.

  v0.9.84 fixed `@gpc-cli/cli` and `@gpc-cli/core`, but `@gpc-cli/api` had not changed version, so it was skipped during publishing and its already-published manifest still carried `"@gpc-cli/auth": "workspace:*"` in `peerDependencies` — which a fresh `npm install -g @gpc-cli/cli` still could not resolve. This release republishes `@gpc-cli/api` (and bumps `core`/`cli` to depend on it) with the specifier resolved to a concrete version. The staged-publish step now also warns when an already-published, unchanged package still leaks the workspace protocol, so this can't be missed again.

## 1.0.43

### Patch Changes

- Response & usage quality: list commands now resume correctly and return a consistent, more faithful shape than the raw Google Play API.
  - fix(api): `paginateAll` now returns a real page-granular continuation token instead of always `undefined`, so `--limit` + `--next-page` can advance past the first batch (reviews, users, purchases, iap, subscriptions). Also fixes voided-purchases dropping its token on the default path.
  - feat(cli): `list` commands return a consistent JSON envelope `{ <key>, nextPageToken, meta.count, message? }` and print a "more results" footer in human mode. **Breaking:** `reviews`/`iap` `list --json` no longer return a bare array (`jq '.[]'` -> `jq '.reviews[]'`).
  - fix(api): map Google's actual `"package not found"` 404 to `API_APP_NOT_FOUND`, and attach a message + suggestion to previously-unmapped HTTP statuses.
  - feat(core): `formatMoney` honors ISO 4217 minor units (JPY=0, KWD/BHD=3) instead of assuming 2 decimals.
  - feat(cli): `reviews list` gains `hasReply`/`lang` columns, an explicit `[truncated]` marker, and a `--full-text` flag.
  - fix(core): CSV/TSV exports neutralize spreadsheet formula injection (cells leading with `= + - @`).

## 1.0.37

### Patch Changes

- Release polish, Fastlane-style changelog fallback, vitals freshness fix

## 1.0.36

### Patch Changes

- Smarter changelog generation. `gpc changelog generate` reads your local git log, clusters related commits, lints subjects against project voice, and emits canonical GitHub Release markdown, JSON, or a paste-ready LLM prompt. Pipe `gpc changelog generate | gh release create vX -F -` to ship a release end-to-end. The existing `gpc changelog` (read-only viewer) is unchanged — `generate` is a new subcommand.
- Updated dependencies
  - @gpc-cli/auth@0.9.14

## 1.0.35

### Patch Changes

- Smarter tab-completion. Bash, zsh, and fish scripts now fill in live values for --profile, --app, and --track at TAB time by consulting your config and the gpc status cache (no API calls, under 150ms cold). Homebrew installs completion files automatically, so brew install yasserstudio/tap/gpc means TAB completion works in a fresh shell with zero setup. Zsh completion upgraded to real \_arguments integration.
- Updated dependencies
  - @gpc-cli/auth@0.9.13

## 1.0.34

### Patch Changes

- Hotfix: `gpc vitals lmk` was 404'ing in v0.9.58 because the metric set name shipped with the wrong identifier (`lowMemoryKillerRateMetricSet`). Google's Play Developer Reporting API actually exposes the resource as `lmkRateMetricSet`, with metrics `userPerceivedLmkRate`, `userPerceivedLmkRate7dUserWeighted`, `userPerceivedLmkRate28dUserWeighted`, `distinctUsers`. The corrected name is now in the type union and the query path. Verified live against a production app.

## 1.0.33

### Patch Changes

- QoL & Discoverability release.

  **Breaking**: `gpc vitals lmk` now returns correct LMK rate metrics (`lmkRate`, `userPerceivedLmkRate`, weighted variants). Before v0.9.58 it returned stuck-background-wakelock data due to a misconfiguration. Expect different values; the old output was mislabeled.

  **New**: shell completion now introspects the live Commander tree — new commands and plugin-registered commands complete automatically. Constrained flag values (options with `.choices()`) now surface via TAB in bash/zsh/fish/powershell.

  **Fixed**: `gpc vitals compare <metric>` and `gpc vitals watch --metric <name>` now accept `wakeup`, `lmk`, `error-count`. `THRESHOLD_CONFIG_KEYS.lmk` corrected from `stuckWakelockRate` to `lmkRate`.

## 1.0.32

### Patch Changes

- API fixes, new endpoints, type completeness

## 1.0.31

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

## 1.0.30

### Patch Changes

- 0a728e4: API freshness audit (synced with Jan 2026 Google Play API release notes) and a multi-profile CLI fix.
  - fix(api): correct `offerPhase` shape — union object on `SubscriptionPurchaseLineItem`, not a string, and not on the V2 root
  - feat(api): type `revokeSubscriptionV2` request body with `revocationContext` union (`fullRefund`, `proratedRefund`, `itemBasedRefund`)
  - feat(api): type `acknowledgeSubscription` body with optional `externalAccountId`
  - docs(api): clarify `subscriptionsv2.defer` add-ons behavior
  - fix(cli): `--profile` / `-p` global flag now actually switches profiles. Previously silently ignored — all commands used the default profile

- Updated dependencies [0a728e4]
  - @gpc-cli/auth@0.9.12

## 1.0.29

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

## 1.0.28

### Patch Changes

- fix: skip edits.validate for rejected apps, publish dry-run params, importTestersFromCsv commitOptions, expansion upload validation

## 1.0.27

### Patch Changes

- API completeness: missing Google Play API parameters, new CLI flags, expansion files resource

## 1.0.26

### Patch Changes

- API completeness, RTDN, rate limiter rewrite, bug fixes

## 1.0.25

### Patch Changes

- Deep code review, error handling overhaul, doctor enhancements, 7 new API endpoints
- Updated dependencies
  - @gpc-cli/auth@0.9.11

## 1.0.24

### Patch Changes

- Code review fixes, API catch-up (5 new endpoints → 192 total), deprecation roadmap doc.

## 1.0.23

### Patch Changes

- fix: X-GUploader-No-308 header for resumable uploads + 12 enhanced error messages

## 1.0.22

### Patch Changes

- fix: resumable upload final chunk completion detection and hardening

## 1.0.21

### Patch Changes

- Resumable uploads, Google best practices compliance, bug fixes

## 1.0.20

### Patch Changes

- fix: security and code quality improvements
  - fix(cli): replace execSync shell interpolation with spawnSync array args in `gpc plugins install/uninstall` — eliminates command injection risk when plugin names contain shell metacharacters
  - fix(api): rename internal `ApiError` class to `PlayApiError` to eliminate naming collision with `@gpc-cli/core`'s `ApiError` — no behavioral change, single import site updated
  - fix(core): replace `process.exit(2)` with a thrown error in `runWatchLoop()` validation — core packages should not call `process.exit` directly
  - fix(cli): change `workspace:^` to `workspace:*` for `@gpc-cli/auth` dependency — consistent with all other workspace packages

## 1.0.19

### Patch Changes

- v0.9.35 — The Big One: Full Pre-1.0 Feature Release

  Bug fixes: version reporting (Bug J), stale edit session auto-retry (Bug I), vitals lmk metrics (Bug H), Windows installer (Bug K), docs flags (Bug L), validate color output.

  Terminal UX: dynamic table width, numeric right-alignment, bold headers, spinner on status.

  Onboarding: gpc auth login interactive wizard, gpc quickstart guided setup, gpc auth setup-gcp, destructive command confirmations, pager for long lists.

  Listing text: gpc listings lint/analyze (local lint + remote analysis), push preflight gate, enhanced diff with word-level inline changes.

  New commands: gpc grants, gpc reviews analyze (local NLP sentiment), gpc vitals compare-versions, gpc vitals watch --auto-halt-rollout, gpc train (staged rollout pipeline), gpc quota, gpc subscriptions analytics, gpc games (Play Games Services), gpc enterprise (Managed Google Play).

  API additions: orders.get/batchGet, grants CRUD, refundSubscriptionV2, batchMigratePrices, GamesApiClient, EnterpriseApiClient.

## 1.0.18

### Patch Changes

- Bug fixes and branding update: fix gpc version --json, fix GPC_DEBUG argv mutation, warn on --vitals-gate with --dry-run, update product name to GPC — Google Play Console CLI
- Updated dependencies
  - @gpc-cli/auth@0.9.10

## 1.0.17

### Patch Changes

- fix: `bundles.upload` always threw "Upload succeeded but no bundle data returned" — Google Play API returns `Bundle` directly (not `{ bundle: Bundle }`); changed to `http.upload<Bundle>` and return `data` directly

## 1.0.16

### Patch Changes

- fix: vitals API endpoints, upload timeout auto-scaling, empty output messages, table formatting, HTML error sanitization

## 1.0.15

### Patch Changes

- fix: OTP update regionsVersion + updateMask, table cell truncation, flatten list output, readJsonFile helper, releases diff, subscriptions diff, otp diff

## 1.0.14

### Patch Changes

- Fix regionsVersion query param on subscription update, fix table [object Object] display

## 1.0.13

### Patch Changes

- 577b462: Fix subscriptions create/update validation, add regionsVersion query param, and improve empty output messages

## 1.0.12

### Patch Changes

- fix: resolve 5 bugs found during live testing
  - Fix --output flag ignored (table/yaml/markdown/junit formats now work)
  - Fix recovery list using POST instead of GET, add --version-code filter
  - Fix iap list/get using deprecated inappproducts API (now uses oneTimeProducts)
  - Fix vitals errors/anomalies missing OAuth scope (playdeveloperreporting)
  - Fix data-safety get/update incorrectly using edits workflow
  - Add missing query params for subscriptions and inappproducts create/update

- Updated dependencies
  - @gpc-cli/auth@0.9.9

## 1.0.11

### Patch Changes

- fix: correct API endpoint paths for subscriptions and convertRegionPrices
  - Remove incorrect `/monetization/` segment from all subscription API paths (list, get, create, update, delete, basePlans, offers)
  - Fix convertRegionPrices path from `/monetization/convertRegionPrices` to `/pricing:convertRegionPrices`
  - Add troubleshooting docs for enabling the Play Developer Reporting API for vitals commands

## 1.0.10

### Patch Changes

- fda9c08: Pre-1.0 hardening: input validation, security review, expanded test coverage, performance benchmarks, license compliance, docs polish
- Updated dependencies [fda9c08]
  - @gpc-cli/auth@0.9.8

## 1.0.9

### Patch Changes

- fix: add missing error suggestions and enhance gpc doctor
  - Added suggestions to 3 API error fallbacks (null-byte path, network retry, upload retry)
  - Clarified help text for internal-sharing, generated-apks, external-transactions
  - Enhanced gpc doctor from 4 to 8 checks: config/cache dir permissions, proxy validation, CA cert, DNS resolution
  - Added --json output mode and severity levels (pass/fail/warn/info) to gpc doctor

## 1.0.8

### Patch Changes

- a87f244: v0.9.9 — Final pre-launch release with full API coverage, CLI polish, and migration tooling.

  New: track CRUD, externally hosted APKs, purchase options, IAP batch sync,
  JUnit XML output, progress spinners, bulk image export, Fastlane migration wizard,
  full shell completion, --ci mode, --json shorthand, typo suggestions.
  932 tests passing.

## 1.0.7

### Patch Changes

- be026d0: Complete API coverage: device tiers, internal app sharing, generated APKs, one-time products, app recovery create + targeting. Pagination on all list commands, dry-run on apps update, requireConfirm bug fix.

## 1.0.6

### Patch Changes

- c27752c: New API coverage (recovery, data safety, external transactions), DX improvements (--sort, --notify, git-based release notes, fish/PowerShell completions), typed error audit, and SDK READMEs.
- Updated dependencies [c27752c]
  - @gpc-cli/auth@0.9.7

## 1.0.5

### Patch Changes

- Enhanced dry-run for releases, auto-update checker, and 88 new edge case tests
- Updated dependencies
  - @gpc-cli/auth@0.9.6

## 1.0.4

### Patch Changes

- Security hardening, input validation, and bug fixes across all packages
- Updated dependencies
  - @gpc-cli/auth@0.9.5

## 1.0.3

### Patch Changes

- 74636b6: Add HTTP compression (Accept-Encoding: gzip), connection keep-alive, and parallel pagination support for improved network performance.
- 71d71ef: Add in-memory token cache with mutex to prevent concurrent refresh races. Move token fetch outside the HTTP retry loop so transient failures no longer trigger redundant token generations.
- Updated dependencies [71d71ef]
  - @gpc-cli/auth@0.1.3

## 1.0.2

### Patch Changes

- 0a55387: Add README files for all npm packages
- Updated dependencies [0a55387]
  - @gpc-cli/auth@0.1.2

## 1.0.1

### Patch Changes

- 5504b8e: Add publishConfig with public access for npm publishing
- Updated dependencies [5504b8e]
  - @gpc-cli/auth@0.1.1

## 1.0.0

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
  - @gpc-cli/auth@0.1.0
