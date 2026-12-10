# Changelog

All notable changes to GPC are documented here.

Format: [Conventional Commits](https://www.conventionalcommits.org/) with user-facing language.
Versioning: `0.9.x` pre-release series → `1.0.0` public launch.

---

## v1.3.0

A minor release: plan transitions for student plans, four new preflight checks for Google Play's 2027 requirements, three dated readiness items, `gpc publish --copy-notes-from`, and agent skills installed from a pinned, reviewed commit.

- feat: `gpc purchases subscription schedule-transition <token>` moves a subscriber to the base plan's transition target at a renewal, for example from a student plan to the standard plan. `--mode tentative|definite` is required (a definite transition can never be cancelled) and the time is `--effective-after <rfc3339>` or `--in-days <n>`, 30 to 397 days ahead. GPC reads the purchase first and stops if the base plan has no transition target or a transition is already scheduled or completed (`TRANSITION_*` error codes). Non-interactive runs need `--yes`. `subscription get` shows the transition. Experimental: not yet run against a real transition-enabled purchase. New [Plan transitions guide](https://yasserstudio.github.io/gpc/guide/plan-transitions).
- feat: `gpc publish --copy-notes-from <track>` reuses the release notes of the latest release on another track, in every language, like `releases upload --copy-notes-from` (GH #123).
- feat: preflight `size-dex-optimization`. An app with more than 10 MB of DEX code is reminded of Google Play's February 15, 2027 optimization requirement (games: above 50 MB). It is a warning when the bundle has no R8 mapping file, info otherwise.
- feat: preflight `large-screen-restrictions-ignored` (info) names each activity whose orientation lock, `resizeableActivity="false"` or aspect ratio limit Android 16 and later ignore on large screens. At API 37 the opt-out stops working. Games are skipped.
- feat: preflight `targetSdk-api37-upcoming` (info): new apps and updates must target API 37 from August 2027.
- feat: preflight `policy-manage-contacts-declaration` (info) for apps that request `MANAGE_CONTACTS`, which needs a Play Console declaration from August 25, 2027.
- feat: `gpc verify checklist` has 14 items. New: the February 1, 2027 trader status declaration (Play becomes an online marketplace in the EEA and the UK on March 1, 2027), adaptive quality Tier 3 on foldables and 3 foldable screenshots (April 2027). The memory and DEX requirements are dated February 15, 2027.
- feat: `gpc install-skills` installs the agent skills from one gpc-skills commit pinned in each GPC version, fetched with `git` and checked before anything is written. No npm package runs during the install. New `--skill`, `--ref` and `--output json`; a custom `--repo` needs `--ref <full sha>`; `--all` now means every skill. This changes flags under the stability policy's unsafe-default rule: installing whatever code was latest at install time was the unsafe default. `git` must be on PATH.
- fix: `gpc tracks update --file` sends `"userFraction": 1` as a full release instead of passing it to Google, which rejected it. A conflicting status, an invalid fraction or missing versionCodes fails before any edit is opened (`RELEASE_STATUS_CONFLICT`, `RELEASE_INVALID_FRACTION`, `TRACK_MISSING_VERSION_CODES`, exit 2).
- docs: `gpc users` and `gpc grants` list Google's connected-apps permissions (`CAN_VIEW_CONNECTED_APPS_GLOBAL`, `CAN_EDIT_CONNECTED_APPS_GLOBAL`) and stop leading with the deprecated `CAN_SEE_ALL_APPS` and `CAN_ACCESS_APP`. External transactions need the Manage orders and subscriptions permission. New [Play API Quirks](https://yasserstudio.github.io/gpc/reference/play-api-quirks) page.

**Tests:** 3,378 (+155).

## v1.2.1

A patch release: `--rollout 100` works, and developer verification dates follow Google's global rollout.

- fix: `--rollout 100` releases to all users instead of failing with "User fraction must be ... lower than one". It affected `gpc publish`, `releases upload`, `releases promote` and `releases assign`. `releases rollout increase --to 100` and a release train stage with `"rollout": 100` now complete the rollout.
- fix: `releases upload --rollout 10` without `--status` failed because Google rejects a completed release with a rollout fraction. A staged rollout is now sent as in progress unless you pass `--status halted`.
- fix: a `--status` that Google would reject next to the rollout (`--rollout 100 --status inProgress`, `--rollout 10 --status completed`) fails before any upload with `RELEASE_STATUS_CONFLICT` (exit 2).
- fix: developer verification. `gpc preflight`, `gpc verify`, `gpc verify checklist` and `gpc doctor` now say the global rollout begins in January 2027 and that Google asks every developer to verify and register their apps by March 1, 2027. They described only the four-country start. `gpc verify --json` fields are unchanged.
- docs: the users and grants pages, `grants create --help` and the llms files list the permission names Google accepts (`CAN_SEE_ALL_APPS`, `CAN_ACCESS_APP`, ...). They used to show values such as `ADMIN` that Google rejects.

**Tests:** 3,223 (+34).

## v1.2.0

A minor release: GPC now creates, checks and targets subscription retention offers, and reads what happens after a subscriber accepts one. **CI impact:** `gpc purchases subscription cancel`, `cancel-v2`, `defer`, `defer-v2`, `target-offer` and `untarget-offer` now need `--yes` in a non-interactive run, like refunds (see below).

- feat: retention offers. `gpc subscriptions offers create <product> <base-plan> --retention cohort|per-user --offer-id <id> --discount <fraction>` builds the offer from the base plan, copying its billing period and regions. Cohort offers take `--min-duration`, `--multiple-claims`, `--cooldown`, `--start` and `--end`. The offer is created as a draft; `--activate` also activates it. `offers update` accepts the same targeting flags. New [Retention Offers guide](https://yasserstudio.github.io/gpc/guide/retention-offers).
- feat: `offers create` and `offers update` check a retention offer against Google's rules before sending it and list every problem at once (`RETENTION_OFFER_INVALID`, exit 2). `gpc subscriptions offers template retention [--per-user]` prints a starting file.
- feat: `gpc purchases subscription target-offer <token> --offer <id>` and `untarget-offer` show a per-user retention offer to one subscriber, or stop showing it. Google's errors map to `OFFER_NOT_PER_USER`, `OFFER_NEVER_ACTIVATED` and `SUBSCRIPTION_EXPIRED`.
- feat: accepted offers. `gpc rtdn decode` names notification type 21, `SUBSCRIPTION_PLAN_TRANSITION_UPDATED`, and `gpc purchases subscription get` shows a `planTransition` row and the offers targeted at the subscriber.
- feat: `gpc purchases subscription cancel-transition <token> --product-id <id>` cancels a pending plan transition. It is marked experimental because Google documents no error responses for it yet.
- feat: `cancel-v2` and `revoke` accept `--etag`, so Google applies the request only if the subscription has not changed since you read it. A mismatch exits 4 (`SUBSCRIPTION_ETAG_MISMATCH`).
- fix (**breaking for CI scripts**): `cancel`, `cancel-v2`, `defer`, `defer-v2`, `target-offer` and `untarget-offer` used to run without confirmation in CI. They change what a subscriber pays, so a non-interactive run now needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit 2) and sends nothing. `--dry-run` needs no `--yes`, but it now rejects a bad `--expiry` or `--type` just as the real run does.
- fix: `defer --expiry` must be an RFC 3339 time with a time zone (`SUBSCRIPTION_EXPIRY_INVALID`), and `cancel-v2 --type` must be `USER_REQUESTED_STOP_RENEWALS` or `DEVELOPER_REQUESTED_STOP_PAYMENTS` (`CANCELLATION_TYPE_INVALID`). Both exit 2 before any request.
- fix: v1 `defer` reads the current expiry through the v2 API, so it keeps working until defer itself shuts down on August 31, 2028. `gpc rtdn decode` marks notification type 8 and `subscriptionId` as deprecated, and v1 `acknowledge` no longer warns, because Google has not deprecated it.
- fix: a `vitals.thresholds` config value that is blank, `true`/`false` or not a number is rejected with `THRESHOLD_INVALID` (exit 2) by `gpc vitals`, `gpc watch` and `releases rollout increase --vitals-gate`. It used to count as 0, so a gate fired on any crash.
- fix: an offer or subscription file saved from `get` and passed back to `update` no longer fails on read-only fields.
- fix: three Google errors now say what to do: `API_REGIONS_VERSION_TOO_OLD` and `API_REGIONS_VERSION_INVALID` for `--regions-version`, and `API_OFFER_NOT_DRAFT` when you delete an offer that was activated (deactivate it instead).
- feat: the `billing-library-deprecated` preflight finding names Google's Android CLI skill that upgrades the Billing Library.
- docs: the authentication pages describe what GPC ships: a service account key or Application Default Credentials. The OAuth browser flow and keychain storage they described never existed.

**Tests:** 3,189 (+237).

## v1.1.0

A minor release: `gpc preflight` now checks which Google Play Billing Library version your app ships, and `gpc status` gates hold on cached data. **CI impact:** an AAB built on Google Play Billing Library 7 or older now fails `gpc preflight` with the default `failOn: "error"` (see below).

- feat: `gpc preflight` checks the Google Play Billing Library version. When an app holds `com.android.vending.BILLING`, preflight reads the library version from the manifest and rates it against Google's deprecation deadlines on the day of the scan: error after the extension deadline, warning after the update deadline, info in the 12 months before it. Google Play stopped accepting new apps and updates on Billing Library 7 after its November 1, 2026 extension deadline, so an AAB on 7 or older now fails the default `failOn: "error"`; the fix is to move to Billing Library 8 or later. A pipeline that never uploads to Google Play can turn the check off with `"disabledRules": ["billing-library-deprecated"]`. A billing app whose version cannot be read gets a `billing-library-version-unknown` info finding. AAB only.
- feat: new `policy-local-network-declaration` preflight advisory. An app targeting Android 17 (API 37) or higher that requests `ACCESS_LOCAL_NETWORK` is reminded that Google Play requires a Play Console declaration for it from August 25, 2027.
- feat: the API client types `RegionalTaxRateInfo.eligibleForStreamingServiceTaxRate`, added by Google in October 2026.
- fix: `gpc status` rates a cached status against the thresholds of the current run. A cached status kept the thresholds of the run that fetched it, so `--threshold` and config `vitals.thresholds` were ignored until the cache entry expired, and a loose threshold from an earlier run could let a later CI gate pass.
- fix: `gpc status` gates no longer pass on data that cannot answer them. A fresh cache is reused only when it holds every requested section for the same `--days` and `--review-days` windows and recorded no errors; otherwise the run fetches live, and `--cached` fails with `STATUS_NO_CACHE` (exit 2). `--ttl` now always decides freshness, where a longer TTL saved by an earlier run used to win, and a `--ttl` that is not a number (such as an unset CI variable) exits 2. With a threshold set, vitals that cannot be read exit 4 (`STATUS_VITALS_UNREADABLE`) instead of 0. `gpc status --all-apps` exits with the failing app's error code when an app fails, instead of 0.
- fix: `gpc status` rejects a rate threshold that can never fire, as the docs already promised: a config rate of 1 or more, negative, blank or not a number, or a `--threshold` of 100 percent or more, exits with `THRESHOLD_INVALID` (exit 2) before any API call instead of leaving the gate open.
- fix: `gpc apps info --app <package>` shows that app instead of the profile's app. A malformed package name is rejected with `INVALID_PACKAGE_NAME`.
- docs: `gpc status --threshold` help and docs say its values are percent, unlike config thresholds, which are fractions. The `gpc status` exit code table is corrected.

**Tests:** 2,952 (+44).

## v1.0.1

A patch release: proxy support on Node 26, corrected policy dates in `gpc preflight`, and dependency security updates. Nothing to change in your scripts unless you rely on `NO_PROXY` (see below).

- fix: on Node 26, `HTTPS_PROXY` / `HTTP_PROXY` were ignored for Google Play API calls, so those requests and their access tokens went around your proxy. GPC now sends them through it. Node 22 and 24, and the standalone binary, were not affected.
- fix: an empty `no_proxy=` no longer hides a `NO_PROXY` that is set.
- fix: a `NO_PROXY` domain now also covers its subdomains, the usual convention: `NO_PROXY=googleapis.com` sends `androidpublisher.googleapis.com` direct. If your network only allows traffic out through the proxy, check that `NO_PROXY` does not list a Google domain.
- fix: `gpc preflight` follows Google's October 29, 2026 policy update. The contacts and precise-location rules for apps targeting Android 17 become mandatory on January 27, 2027 (not October 28, 2026), and both findings now say a Play Console declaration is required.
- fix: the `READ_CALL_LOG` finding no longer says phone-call verification ended on July 15, 2026. Google's policy makes that change on January 27, 2027.
- fix: the geofencing foreground-service finding no longer gives an Android 17 date that Google never published.
- chore: security updates to dependencies of the optional AI translation feature. `npm audit` is clean on a fresh install.
- chore: GPC now needs Node.js 20.18.1 or later.

**Tests:** 2,908 (+2).

## v1.0.0

GPC is stable. This is the same code as 1.0.0-rc.2, which passed its soak with a live check of every vitals gate on a production app, through the npm package and the standalone binary. Nothing you run changes when you upgrade from rc.2.

- feat: semantic versioning from here on. Commands, flags, exit codes, `--json` output, error codes and config keys stay stable within 1.x, and anything deprecated keeps working until 2.0. See [Versioning and Stability](https://yasserstudio.github.io/gpc/reference/stability).
- docs: new [Versioning and Stability](https://yasserstudio.github.io/gpc/reference/stability) page.
- chore: development-only dependency updates (docs site and test tooling); no change to the installed packages.

If you are coming from 0.9.x, read the rc.1 and rc.2 notes below first: both contain changes that can affect a CI pipeline, such as vitals thresholds now being fractions (`0.02` means 2%).

## v1.0.0-rc.2

Fixes found by using rc.1 on a real app during the soak. All of them are in vitals: `gpc vitals`, `gpc watch`, `gpc status`, `gpc train` and the rollout `--vitals-gate`. Several gates you may rely on in CI could not fire, so check the two breaking changes before you upgrade a pipeline.

### Vitals gates

- fix: `gpc watch` now reads vitals values and breaches. Before, it never got a value back from Google, so `--on-breach halt` could not halt a rollout, however bad the crash or ANR rate was.
- fix: `gpc watch` and `gpc status` no longer ask for days Google has not published yet. Vitals data often lags three days or more, and those requests failed, which left the watch gate blind and `gpc status` showing "No vitals data available".
- breaking: a vitals rate threshold is a fraction (`--threshold 0.02` means 2%), and a value of 1 or more is now refused with `THRESHOLD_INVALID` (exit 2). Our docs showed `--threshold 2.0`, which a crash or ANR rate can never reach, so a gate copied from them never fired. If your CI uses one, change it to the fraction. The same applies to `gpc watch --crash-threshold` and the other watch rate thresholds.
- breaking: `gpc train advance` no longer moves to the next stage when its crash or ANR gate has no data. It stays where it is and exits 6 with `TRAIN_GATE_NO_DATA`; run it again once Google has published the data.
- fix: `--threshold` compares the worst value of the most recent day. Startup and error-count results have one row per start type or report type, and `--dim` adds more, so the old gate checked whichever row happened to come last.
- fix: `gpc watch` shows a metric it cannot read as unreadable, with the reason, and exits 4 instead of 0 when a watched metric could not be checked. It also judges the latest day instead of an 8-day average, which hid a spike in a fresh rollout.
- fix: `gpc releases rollout increase --vitals-gate` blocks the increase when it has no threshold, cannot read vitals or gets no data, instead of warning and increasing anyway. Its threshold, `vitals.thresholds.crashRate`, is now a fraction like everywhere else; it was the one place that read it as a percentage.
- fix: `gpc vitals watch --threshold` validates the value and shows it as a percentage, and failed polls print a warning instead of nothing.
- fix: `gpc status` and `gpc watch` report slow starts for the worst start type (cold, warm or hot) instead of averaging them, which hid a bad cold-start rate.
- note: `gpc vitals startup --threshold` and `vitals error-count --threshold` now compare the worst start type or report type of the latest day. A threshold tuned on rc.1, which compared whichever row came last, may start to breach.
- fix: `gpc vitals memory-rss --threshold` and `memory-bitmap --threshold` compare against the P90 value instead of always stopping with `THRESHOLD_NO_DATA`.

### Vitals commands

- fix: `gpc vitals startup --dim <dimension>` works. It used to drop the start type that Google requires, so every `--dim` query failed. Results now show the start type alongside your dimension. The same fix applies to `vitals error-count --dim`, and slow starts now appear in `vitals overview`, `vitals compare`, `vitals compare-versions` and `gpc status`.
- fix: `gpc vitals rendering` on an app that is not a game now explains that Google serves slow-rendering data to games only (`API_METRIC_GAMES_ONLY`), instead of suggesting your credentials are wrong. `vitals overview` and `gpc status` skip it for non-game apps.
- fix: `gpc vitals overview` names any metric it could not read (on stderr, and under `unavailable` with `--json`), and exits 4 when every metric fails. Before, it printed "No vitals data available" and exited 0.

### Everything else

- fix: a malformed `--app` value, such as one with a stray space or `-a=com.example.app`, now fails at once with `INVALID_PACKAGE_NAME` (exit 2) instead of a confusing "not found" from Google.
- fix: `gpc doctor` states that developer verification has been enforced since September 30, 2026 in Brazil, Indonesia, Singapore and Thailand.
- docs: every vitals and watch threshold example uses fractions, examples no longer show options that do not exist (`--window`, `--version`, `--duration`), and `gpc train` examples show its real config file. `vitals overview` documents its real `--json` output. New error codes `API_METRIC_GAMES_ONLY`, `INVALID_PACKAGE_NAME`, `THRESHOLD_INVALID` and `TRAIN_GATE_NO_DATA`.
- fix: messages now say vitals data lags 2 to 4 days, not 1 to 2.
- docs: the SDK guide and the `@gpc-cli/core` README show the real API (`resolveAuth`, `createApiClient`, `createReportingClient`); both described functions and options that do not exist. The CI vitals-gate samples read the real `--json` output.
- docs: every command in the docs now exists. A check of all 1,944 documented `gpc` command lines against the real CLI found 105 that did not, such as `gpc upload --package`, `gpc vitals check`, `releases halt` and `--rollout 0.1` (rollout takes a percentage, `--rollout 10`). They are fixed, and the check now runs with the test suite so the docs cannot drift again.
- fix: the hint printed by `gpc purchase-options` pointed to `otp offers activate` and `deactivate`, which do not exist. It now points to `gpc otp purchase-options batch-update-states`.
- docs: the blog now carries the earlier articles first published on Dev.to and X (updated for 1.0), each with a cover image.
- docs: `gpc train` documents what it really does: `advance` has to be scheduled, a paused train restarts with `start --force`, and `abort` does not halt the rollout (use `gpc releases rollout halt`).
- docs: the README preview shows real `gpc status` output (slow starts as a rate, not a time).
- docs: GPC collects no telemetry, and the docs now say so. The security guide lists every request GPC makes outside Google's APIs (the daily update check, off with `GPC_NO_UPDATE_CHECK=1` and skipped in CI, and the GitHub calls behind a few commands). The homepage leads with the standalone binary install.
- docs: the blog has an RSS feed (`/blog/feed.xml`), cover images on posts and in the list, reading times, a social preview image per post, and every post in the sidebar.
- docs: the docs site shows the GitHub star count in its header, the release banner is current again (it still announced v0.9.70), and shell examples no longer draw the window dots over the "terminal" label.

**Tests:** 2,906 (+62).

---

## v1.0.0-rc.1

The release candidate for GPC 1.0.0. It carries the fixes from the pre-1.0 security review and a live test against real Play accounts. If nothing critical turns up over the next two weeks, this build becomes 1.0.0.

### Safer by default

- breaking: `gpc purchases orders refund`, `orders review-refund`, `purchases subscription revoke` and `gpc external-transactions refund` now require `--yes` when they run without a terminal (CI, piped input, `--no-interactive`). Before, they confirmed automatically and moved money. `--dry-run` never needs `--yes`.
- breaking: `gpc vitals` and `gpc anomalies list` now fail (exit 4) when they cannot read vitals because the Reporting API is off or the service account has no access. Before, they printed "no data" and exited 0, so a `--threshold` gate in CI could pass without reading a single metric.
- breaking: a `gpc vitals ... --threshold` run that gets no value back (wrong `--app`, data lag, an app with no traffic) now exits 6 with `THRESHOLD_NO_DATA` instead of passing.
- breaking: usage mistakes such as an unknown option or a missing argument now exit 2, as the exit-code reference has always said. They exited 1 before.
- fix: `gpc listings images sync --delete` stops with an error when it cannot read a local image directory, instead of treating it as empty and deleting the matching images on Google Play.
- fix: the refund-review token passed to `orders review-refund` is no longer included in `--notify` webhook messages or plugin hook data.

### Reliability

- fix: `gpc preflight` stays within a small, fixed amount of memory on bundles with very many native libraries, and says so when it could not check every library for 16 KB alignment.
- fix: `gpc reports download` limits how large a downloaded or unpacked report can grow, and a corrupt archive now fails with a clear error instead of crashing.
- fix: saving a Play Games achievement or leaderboard with `get --json` and pushing it back no longer sends a placeholder in place of its token.
- fix: review exports to CSV quote every line break, so a review cannot spill into a new spreadsheet row.
- fix: saved report files stay readable only by you, even when the file already existed.
- fix: `gpc update` and the update notice understand release candidates, so anyone on this build is offered 1.0.0 when it ships.

### Docs

- docs: `purchases orders refund` documents its real `--revoke` option (the listed `--full-refund` and `--prorated-refund` never existed), and `subscription revoke` documents `--refund-type` and `--product-id`.
- docs: new error codes `CONFIRMATION_REQUIRED`, `IMAGE_SYNC_DIR_UNREADABLE` and `THRESHOLD_NO_DATA`.

**Tests:** 2,844 (+35).

---

## v0.9.99

`gpc preflight` measures what a device actually downloads and stops failing valid apps, `gpc external-transactions refund` works, and GPC matches Google Play's September API update.

- fix: `gpc preflight` now estimates the download for one device instead of adding up the whole App Bundle. A device receives only its own ABI, and debug symbols, bundle metadata and on-demand or fast-follow modules never reach it, so multi-ABI Flutter and React Native bundles are no longer flagged at several times their real size. The default warning threshold is now 200 MB, the size at which Google Play shows users on mobile data a large-download dialog; a threshold you set in `.preflightrc.json` is unchanged. Thanks to @finnvyrn for the report (#116).
- fix: `gpc preflight` no longer raises an error for every service without a foreground service type. Library services such as Firebase, WorkManager and push SDKs do not need one, and a typical Flutter app failed the default CI gate with around 18 false errors. It is now a single warning when the app requests foreground services but no service declares a type.
- fix: `gpc external-transactions refund` now sends the refund time and refund ID that Google Play requires, so refunds are accepted. A refund must say whether it is `--full` or `--partial-amount` (with `--currency` and a unique `--refund-id`), the confirmation prompt shows the amount, and invalid options stop before anything is sent.
- feat: `gpc external-transactions create` supports Google's US external content links program, and one-time product offers support Play Games Rewards, with documented payloads and the program's reporting deadlines.
- breaking: SDK only. The TypeScript types for one-time product offers and purchase option regional pricing now match Google's schema. CLI behavior is unchanged.
- docs: the external transactions and one-time product offer pages now show the flags and payloads Google Play actually accepts, and the preflight docs note that manifest checks currently run on App Bundles only.

**Tests:** 2,809 (+56).

---

## v0.9.98

`gpc users` works again against the live API, proxies are applied reliably and never silently bypassed, and a dependency security fix.

- fix: `gpc users list` and `gpc users get` no longer fail with "Pagination is not currently available". Google returns every user in one response and requires GPC to ask for it that way. Thanks to @suropark for the fix (#114).
- fix: `HTTPS_PROXY` and `HTTP_PROXY` now always work on npm installs, and `NO_PROXY` is honored.
- fix: if a proxy is configured but cannot be used, GPC now stops with a clear network error instead of quietly connecting directly and sending your credentials around the proxy. Proxy addresses, which can contain passwords, are never printed in errors or `gpc doctor` output.
- fix: `gpc doctor` no longer warns about config keys that GPC itself writes or documents.
- fix: updated the AI libraries behind `--ai` release-note translation to versions with a published security fix.
- docs: proxy setup now documents `NO_PROXY` and removes a config-file proxy setting that never existed.

**Tests:** 2,753 (+12).

---

## v0.9.97

Memory vitals for Google Play's February 2027 quality requirements, plus a full audit of GPC's Google API coverage.

- feat: `gpc vitals memory-rss` queries anonymous RSS plus swap usage at P50, P75, P90, P95, and P99.
- feat: `gpc vitals memory-bitmap` queries bitmap memory usage at the same percentiles.
- feat: both memory commands support Google's new hardware and app-state dimensions, enforce daily aggregation, and apply `--threshold` to P90, the percentile Google Play's February 2027 quality requirements use.
- fix: Google's "changesNotSentForReview must not be set" response is now reported separately from the "required" response, so the suggestion matches what Google asked for.
- docs: audited the live Android Publisher, Play Developer Reporting, Play Custom App, Games Configuration, Games Management, and Games runtime discovery documents. GPC covers 234 publisher-focused operations across four Google Play APIs.
- docs: the Android Publisher operations reserved for third-party app-store operators and the Games Management tester/reset operations are documented as intentionally outside GPC's publisher workflow.
- docs: the MIT license, contribution policy, Store Listing Experiments limitation, and package descriptions now agree everywhere.

**Tests:** 2,741 (+8).

---

## v0.9.96

One-time product writes reach Google again, chargebacks can be answered from the terminal, and the client matches Google's latest API surface.

- fix: `gpc one-time-products create` and `update` no longer fail with a route-not-found error. Google Play serves the write route under a different spelling than the read routes, and GPC now uses the one Google actually answers.
- fix: `gpc one-time-products offers get`, `create`, `update`, and `delete` no longer fail the same way. Google publishes no single-offer endpoints, so these commands now go through Google's batch offer endpoints with the same flags and output. `--purchase-option` is now required for them.
- feat: `gpc purchases orders review-refund` answers a chargeback dispute within Google's 24-hour window: refund preference, whether a sample or trial was offered, and optional usage evidence. `gpc rtdn decode` now recognises the pending refund review notification and surfaces its token.
- feat: `gpc app-signing enroll` and `gpc app-signing rotate` for Play App Signing with a self-hosted Google Cloud KMS key. Advanced, compliance-driven use only; standard Play App Signing stays in Play Console. Certificate files are checked before anything is sent, so a private key can never be uploaded by mistake.
- feat: `gpc listings images upload` and `images sync` gain `--ai-generated` to record Google Play's AI-generated image attestation.
- feat: `gpc device-tiers create --allow-unknown-devices` accepts device IDs Play has not catalogued yet.
- feat: `gpc verify checklist` tracks Google Play's August 26, 2026 quality requirements: the February 2027 memory thresholds and the April 2027 Zero-Tap Sign-In requirement. Every checklist item can now be answered interactively.
- fix: Play Games icon upload reports `API_ENDPOINT_RETIRED` with Google's own message when the upload endpoint Google removed from its published API is unavailable, instead of a bare 404.
- fix: `gpc rtdn decode` no longer crashes on a partial chargeback notification.
- feat: typed client gains the new Play API fields for deferred item removal, unprotected generated APKs, and list page info.

**Tests:** 2,733 (+103).

---

## v0.9.95

Command flags now work the way the help text says they do, and profiles can no longer lose data.

- fix: subcommand flags that share a name with a global flag are no longer silently ignored. `gpc auth login --profile` now creates the profile, `gpc init --app` uses the package you passed, `gpc install-skills --yes` skips prompts, and `gpc migrate fastlane --dry-run` no longer writes files.
- fix: renamed flags that never worked because of the same conflict: `reviews export --output-file`, `migrate fastlane --out-dir`, `status --desktop-notify`, and `generated-apks download` / `system-apks download` `--output-file` (both commands previously failed on every invocation).
- fix: re-running `auth login --profile <name>` updates that profile's credentials in place instead of erasing its other settings, so key rotation is safe.
- fix: `auth logout --profile <name>` clears only that profile's credentials instead of deleting the whole profile, and can no longer leave the CLI pointing at a profile that does not exist.
- fix: `doctor --fix` no longer overwrites an existing config file that failed to load.
- fix: `auth login --adc --profile` now returns a usage error instead of silently ignoring the profile.
- feat: `status --watch` now delivers `--desktop-notify` notifications on every poll cycle.
- docs: repaired the documentation site build and the homepage coverage links, which returned 404.

**Tests:** 2,630 (+18).

Upload errors now name the real problem, and plugins are trusted on evidence rather than on their name.

- fix: upload failures caused by an incomplete Play Console "App content" declaration are no longer reported as service account permission errors. They return `API_DECLARATION_REQUIRED`, quote Google's own explanation, and point at Policy -> App content.
- fix: requests rejected for insufficient OAuth scopes are no longer reported as missing Play Console permissions.
- feat: `gpc preflight` flags apps requesting foreground service permissions with an informational `policy-app-content-declaration` finding, so the declaration can be completed before uploading rather than after a rejection.
- security: plugins are no longer trusted because of their package name. Trust is read from the installed package itself.
- feat: plugin request, response, and command-error hooks now run, with credentials redacted from everything a plugin can observe. Plugin authors can mark their own command options as sensitive.
- breaking: third-party plugins must declare which hooks they use before they can load. Existing approvals keep working with a warning; approvals stored as relative paths need approving again.

**Tests:** 2,612 (+72).

---

## v0.9.93

Report downloads are now real: stats and financial CSVs straight from Google Play's report bucket.

- feat: `gpc reports list`, `gpc reports download stats`, and `gpc reports download financial` now fetch Play bulk reports directly from your account's Cloud Storage bucket, decompressed and decoded to clean UTF-8 CSV. They previously only explained where to find the files.
- feat: `--dimension` on stats downloads, `--bucket` override, `reports.bucket` config, and `GPC_REPORTS_BUCKET` environment variable. Financial ZIP archives unwrap automatically (single CSV), save whole with `--output-file report.zip`, or inline every entry with `--json`.
- feat: `gpc doctor` probes report-bucket access and flags a missing Play Console "download bulk reports" grant. New `gpc auth clear-cache` clears cached tokens without touching credentials.
- security: the read-only storage scope is requested only by the reports commands, and cached tokens are keyed by scope so they cannot cross over.

One-time setup: enable "View app information and download bulk reports (read-only)" for your service account in Play Console -> Users and permissions, and set `developerId` (or `reports.bucket`).

---

## v0.9.92

Screenshot ordering fix for store-listing image sync.

- fix: `gpc listings images sync --delete` now preserves screenshot display order, replacing a language and image type in filename order when the order or content differs and skipping sets that are already correct.
- fix: `--delete` no longer removes image types you do not keep locally; a present-but-empty folder still clears that type on purpose.
- perf: a language and image type is cleared in a single API call instead of one delete per image.

---

## v0.9.91

Google Play July 15, 2026 policy update, dependency health, and a docs refresh.

- feat: `gpc preflight` and `gpc verify checklist` track Google's July 15, 2026 policy update. The `READ_CALL_LOG` finding notes that account verification via phone call is no longer an accepted use case and points to the Digital Credentials API (or SMS Retriever API). A new advisory and checklist step cover the mandate that every app on your account be registered in Play Console, since unregistered apps risk removal.
- chore: safe dependency updates (google-auth-library, protobufjs, yauzl, and dev tooling).
- docs: outcome-led homepage, answer-first intros on the Games and Android CLI pages, and benefit-led page metadata.

---

## v0.9.90

Release readiness, review insight, and Play Games sync.

- feat: `gpc doctor --score` grades how ready your app is to publish on an A to F scale, with a weighted breakdown and fix suggestions. `gpc doctor --badge` prints a shareable readiness badge for your README.
- feat: `gpc reviews list --sort newest|oldest|rating` sorts reviews, and `gpc status --full` adds a local topic, sentiment, and keyword breakdown of recent reviews (no review text leaves your machine).
- feat: `gpc games achievements|leaderboards set-icon` uploads icons, and `push`/`pull` bulk-sync configurations to and from a directory of JSON files.
- feat: `gpc preflight` and `gpc verify checklist` surface Google's September 30, 2026 developer-verification enforcement and its first markets.
- ci: the Socket Security scan no longer reports a spurious failure on Dependabot pull requests.

---

## v0.9.89

Preflight scanner reliability fix for the standalone (Homebrew) binary.

- fix: `gpc preflight` (and `preflight manifest` / `preflight permissions`) no longer crashes and then hangs when scanning an AAB or APK on the standalone binary installed via Homebrew. The offline scanner now reads archives the same way on the standalone binary and the npm (Node) install, and can never hang on a corrupt or truncated file.

---

## v0.9.88

Preflight compliance refresh for Google Play's October 28, 2026 sensitive-permission deadlines (apps targeting Android 17 / API 37+).

- preflight: contacts check now cites the October 28, 2026 enforcement date and the Android Contact Picker alternative.
- preflight: new `location-minimal-scope` rule flags `ACCESS_FINE_LOCATION` (info; warning at API 37+).
- preflight: geofencing check updated to the October 28, 2026 API 37+ enforcement window.
- fix: `gpc init` scaffolds `.preflightrc.json` with `targetSdkMinimum: 36` (the current Play floor).

---

## v0.9.87

Consistent list output and compliance docs.

- breaking: `gpc grants list`, `gpc testers list`, and `gpc tracks list` now return the same `--json` envelope (`{ <key>, nextPageToken, meta.count, message? }`) as the other list commands. Table output is unchanged.
- docs: FAQ entry on third-party US app-store listing syndication and the July 22, 2026 opt-out.
- docs: Play Billing Library v8 requirement (August 31, 2026) noted on the subscriptions page.
- docs: Android 17 (API 37) preflight note refreshed.

**Tests:** 2,413 (+5).

---

## v0.9.86

Complete Google Play Games API. Resolves #80 (thanks @softlion).

- feat: full CRUD for achievement and leaderboard configurations via the Games Configuration API (`gamesconfiguration v1configuration`). 10 new endpoints: `list`, `get`, `create`, `update`, `delete` for both resource types.
- feat: `gpc games achievements diff` and `gpc games leaderboards diff` compare local JSON against remote configuration for sync workflows.
- feat: `--game-id` flag, `GPC_GAME_ID` env var, and `games.applicationId` in `.gpcrc.json` for the numeric application ID.
- breaking: `gpc games events` removed. Events are configured through the Play Console UI.
- breaking: existing runtime list commands moved under `gpc games runtime`.

**Tests:** 2,408 (+28). **Endpoint count:** 217 to 227.

---

## v0.9.85

Completes the v0.9.84 install fix.

- fix: `npm install -g @gpc-cli/cli` now installs cleanly. v0.9.84 resolved the internal workspace references in `@gpc-cli/cli` and `@gpc-cli/core`, but `@gpc-cli/api` was unchanged and so was not republished — its already-published manifest still carried a `workspace:` reference (in `peerDependencies`) that a fresh install could not resolve. `@gpc-cli/api` (and the packages depending on it) are republished with concrete versions. The publish step now also warns when an unchanged, already-published package still leaks the workspace protocol.

---

## v0.9.84

Install fix and regional pricing control.

- fix: `npm install -g @gpc-cli/cli` no longer fails with `EUNSUPPORTEDPROTOCOL`. Packages published from v0.9.77 to v0.9.83 leaked internal `workspace:` dependency references that a fresh install could not resolve; publishing now writes concrete versions (and refuses to publish if any `workspace:` specifier remains).
- fix: `--regions-version` is now sent to the Google Play API on `subscriptions` and `one-time-products` create, update, and offer create/update. It was previously accepted but ignored, so price/currency changes always used the default `2022/02` region list. Thanks to @softlion (#79) for the report and fix.

**Tests:** 2,380 (+8).

---

## v0.9.79

Developer clarity, API contract refresh, Android 16 preflight.

- feat: upload, promote, assign, and rollout commands now surface a structured `reviewPending: true` result and a `nextStep` hint when Google rejects the commit due to a pending review -- previously this was a silent internal warning
- feat: bundle processing poll now logs elapsed time and attempt count to stderr (e.g. "Waiting for Google to finish processing bundle... (15s, attempt 3/7)")
- fix: `API_EDIT_EXPIRED` error message now reads "Your edit session expired (they last ~1 hour). No data was lost. Retrying is safe." instead of a generic failure
- feat: upload and assign to the internal track now returns `reviewSkipped: true` and prints "Internal track: no Google review required. Testers will see this build immediately."
- feat: new `API_ROLLOUT_DECREASE_FORBIDDEN` error with actionable suggestion to halt the rollout first, then start a new rollout at the lower fraction
- feat: `--dry-run` on upload now returns `executed` and `skipped` arrays showing exactly which API calls would and would not happen
- feat(api): add `OfferPhaseDetails` interface and `offerPhaseDetails` field on `OrderLineItem.subscriptionDetails` (replaces deprecated `OfferPhase`, sunset Aug 31, 2028)
- feat: `gpc purchases subscription get` now shows `onHoldPendingOrderId` and `gracePeriodPendingOrderId` in table output
- fix(preflight): bump default `targetSdkMinimum` from 35 to 36 (Android 16 requirement, Google enforcement Aug 31, 2026)
- ci: add Node.js 24 to CI test matrix alongside Node 22 (Node 24 becomes `setup-node` default June 16, 2026)

---

## v0.9.78

Track safety, review flag coverage, and a new assign command.

- fix: `gpc tracks update` no longer silently wipes track contents when version codes are passed as strings or nested JSON -- versionCode coercion now handles all input shapes correctly
- fix: `--changes-not-sent-for-review` flag now works on all 15+ commands that modify releases (previously only worked on upload)
- feat: `gpc releases assign` assigns an already-uploaded version code to a track without re-uploading the artifact

---

## v0.9.77

Fix large AAB upload timeout; supply chain hardening.

- fix: large AAB uploads (65MB+) no longer fail with `BUNDLE_PROCESSING_TIMEOUT` -- extended server-side processing poll from ~31s to ~86s (Fibonacci backoff) and added multi-retry guard on validate/commit
- feat: npm publish pipeline now uses Trusted Publisher (OIDC, no long-lived tokens) and Staged Publishing (human 2FA approval)

---

## v0.9.76

Google I/O 2026 response: API parity, docs alignment, blog launch.

- feat(api): add `onHoldStateContext` and `inGracePeriodStateContext` to `SubscriptionPurchaseV2` with `renewalDeclined.pendingOrderId` structure (May 2026 Play Developer API)
- fix(api): remove premature DEP004 warning on `acknowledgeSubscription` (not deprecated per Google)
- fix(api): correct cancel/defer deprecation shutdown date (Aug 2028, not 2027)
- fix(api): full API contract audit -- 50+ type/client fixes against Google's official reference docs
- feat(cli): `gpc purchases subscription revoke` now supports `--refund-type` (full, prorated, item) and `--product-id`
- fix(cli): `gpc purchases orders refund` now uses `--revoke` flag
- feat(docs): blog section with BlogPosting JSON-LD and article OG tags
- docs: May 2026 deprecation wave, alternatives page updated, navigation streamlined

---

## v0.9.75

Data safety API fix and input validation.

- fix(api): `gpc data-safety update` now sends the correct CSV format (`safetyLabels` field) instead of structured JSON
- fix(core): reject missing, empty, or oversized (>1 MB) data safety CSV files with actionable error messages
- docs: data-safety command page rewritten to match real API contract and limitations

---

## v0.9.74

Security hardening release. 16 findings from a deepsec audit addressed across plugin loading, upload, config, CI, and API path handling.

**Security**

- fix(plugins): require explicit approval before executing imported plugin module code (RCE hardening)
- fix(api): validate resumable upload session URI origin against expected upload host (SSRF prevention)
- fix(cli): reject symlinks in `--notes-dir` to prevent path traversal
- fix(cli): stop echoing sensitive values in `gpc config set` output
- fix(cli): strip proxy credentials from `gpc doctor` diagnostic output
- fix(cli): allowlist env vars passed to child processes in skills installer
- fix(core): evaluate vitals thresholds before increasing rollout percentage, not after
- fix(cli): apply `--dry-run` flag to image upload and image delete commands
- fix(api): `encodeURIComponent` on all path parameter interpolations
- fix(cli): redact purchase tokens in RTDN notification output
- fix(api): sanitize sensitive path segments from HTTP error messages
- fix(cli): filter sensitive flags from argv payload in webhook notify
- fix(cli): prevent formula injection in CSV export for review spreadsheets
- fix(core): harden AI changelog prompt against injection via commit message content
- fix(core): per-bucket mutex in rate limiter to fix concurrent waiter race condition
- fix(ci): scope GitHub Actions secrets to upload step only

**CI**

- ci: add deepsec scanning step to CI workflow
- ci: `pnpm.onlyBuiltDependencies` supply chain protection
- ci: lockfile verification on install

**Tests:** 2,281 (unchanged). **Endpoint count:** unchanged at 217.

---

## v0.9.69

SHA-256 image sync, standalone bundle commands, and automatic rescue for rejected-update 403s.

**New**

- feat: `gpc listings images sync` with SHA-256 content-hash dedup — only uploads images that have changed. `--delete` removes remote images with no local match. `--dry-run` previews the diff without touching Play.
- feat: `gpc bundles list/find/wait` — list all bundles, fetch a specific bundle by version code, or poll until a bundle finishes processing (Fibonacci backoff).
- feat: `changesNotSentForReview` auto-rescue — when a commit 403s with this error, GPC detects it and retries with `changesNotSentForReview: true` automatically.
- fix: bundles command auth resolution now uses the shared `getClient` helper.

**Tests:** 2,196 → 2,237 (+41). **Endpoint count:** unchanged at 217.

---

## v0.9.68

Three new features: guided first-time setup, CSV/TSV output formats across all commands, and a `--validate-only` dry-validation flag for publish and upload workflows.

**New**

- feat(cli): `gpc setup` guided first-time setup command walks through auth, config, shell completion, and doctor verification in one flow.
- feat(cli): `gpc setup --auto` mode for CI configures from env vars (`GPC_SERVICE_ACCOUNT`, `GPC_APP`) with zero prompts.
- feat(cli): setup detects existing credentials and config, reuses them with confirmation. Service account auto-detection from common file paths.
- feat(cli): `--output csv` format (RFC 4180 compliant) with quoted fields for commas, newlines, and quotes.
- feat(cli): `--output tsv` format with escaped tabs, newlines, and carriage returns.
- feat(cli): all 39 commands inherit csv and tsv formats automatically via `formatOutput()`. Added to `GPC_OUTPUT` env var, config file, and interactive config wizard.
- feat(cli): `OutputFormat` type extended to `"table" | "json" | "yaml" | "markdown" | "csv" | "tsv" | "junit"`.
- feat(cli): `gpc publish --validate-only` uploads and validates via Google Play API, then discards the edit without committing.
- feat(cli): `gpc releases upload --validate-only` same behavior as publish. Catches real API validation errors (track conflicts, policy violations) before going live.
- feat(cli): `--validate-only` is mutually exclusive with `--dry-run` (explicit error if combined).

**Docs**

- docs: new `commands/setup.md` reference page with examples and comparison table.
- docs: updated 7 docs pages with csv/tsv in output format lists.
- docs: added `--validate-only` to publish.md and releases.md option tables.
- docs: added `gpc setup` to command index, sidebar, and Quick Start guide.
- docs: SEO metadata for setup page.

**Tests:** 2,143 → 2,196 (+53). 10 CSV format tests, 5 TSV format tests, 2 validate-only core tests, 2 config format validation tests, 5 setup command tests, updated completion tests for new format choices. **Endpoint count:** unchanged at 217.

---

## v0.9.64

One-command Play Store release notes. `gpc changelog generate --target play-store --locales auto --ai --apply` now writes translated release notes directly into your draft release. The v0.9.61-v0.9.64 changelog series is complete: git commits to translated, applied Play Store notes in a single command.

**New**

- feat(cli): `--apply` flag on `gpc changelog generate --target play-store` writes generated release notes directly into the draft release on `--track` (default: production). Locales with placeholder or failed status are blocked from writing.
- feat(cli): `--dry-run` with `--apply` previews the payload without touching the Play Store.
- feat(core): retries automatically on 409 Conflict (stale edit) during apply.
- feat(cli): `gpc docs list/show/search/init/web` with 99 embedded documentation pages available offline.

**Fixes**

- fix(core): bundle upload race condition resolved with Fibonacci backoff poll instead of fixed delay.
- fix(cli): strict-mode non-null assertion in docs renderer.

**Tests:** 2,037 → 2,076 (+39). **Endpoint count:** unchanged at 217.

---

## v0.9.63

AI-assisted Play Store translation. `gpc changelog generate --target play-store --locales auto --ai` turns the v0.9.62 `[needs translation]` placeholder into real translated text via your own LLM key. Auto-detects whichever provider key is set: `AI_GATEWAY_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `GOOGLE_GENERATIVE_AI_API_KEY`. Non-reasoning model defaults (`claude-sonnet-4-6`, `gpt-4o-mini`, `gemini-2.5-flash`). If `AI_GATEWAY_API_KEY` is set, requests route via the Vercel AI Gateway — 20+ providers through a single interface plus aggregate cost in USD reported per run.

**New**

- feat(cli): `--ai` flag on `gpc changelog generate --target play-store` translates non-source locales via your own LLM key. Opt-in, off by default.
- feat(cli): `--provider <anthropic|openai|google>` and `--model <id>` override the auto-detected provider and per-provider defaults.
- feat(cli): global `--dry-run` combined with `--ai` prints the per-locale prompt without calling the LLM or spending tokens.
- feat(cli): `--strict` extended to translation failures — exits 1 if any locale fails (`rate_limited`, `auth`, `safety_blocked`, `timeout`, `network`, `no_source`). Collects all failures into one report.
- feat(cli): JSON output adds a top-level `ai` block with `path`, `provider`, `model`, `tokensIn`, `tokensOut`, plus `runId` and `costUsd` on the Gateway path.
- feat(core): Gateway-primary routing via `gateway("anthropic/claude-sonnet-4-6")` from the `ai` package when `AI_GATEWAY_API_KEY` is present, falling back to direct `@ai-sdk/anthropic` / `@ai-sdk/openai` / `@ai-sdk/google` SDKs otherwise.
- feat(core): new `@gpc-cli/core` exports — `translateBundle`, `createTranslator`, `resolveAiConfig`, `fetchAggregateCost`, `classifyError`, `formatPathLabel`.
- perf(core): all four new AI SDK deps are lazy-loaded. `gpc changelog generate` without `--ai` imports none of them — the cold-start budget is preserved. A static-analysis test on the built bundle enforces it.
- feat(core): Gemini 2.5 models automatically have `thinkingConfig.thinkingBudget: 0` applied so users don't pay for reasoning tokens on a translation task.

**Docs**

- docs: [Multilingual Release Notes](https://yasserstudio.github.io/gpc/guide/multilingual-release-notes) guide promoted `--ai` to the primary translation workflow with a full "AI translation" section (env priority, `--dry-run` preview, lazy-loading invariant). `--format prompt` retained as the offline / no-key alternative.
- docs: [`gpc changelog` reference](https://yasserstudio.github.io/gpc/commands/changelog) adds `--ai` / `--provider` / `--model` to the options table and a new exit code `3` for missing AI credentials.
- docs: [Environment Variables reference](https://yasserstudio.github.io/gpc/reference/environment-variables) documents the four new AI provider env vars with priority order and per-provider default models.
- docs: [Exit Codes reference](https://yasserstudio.github.io/gpc/reference/exit-codes) gains the `CHANGELOG_AI_*` error-code prefix and a structured reason-slug table.

**Tests:** 1,999 → 2,037 (+38). **Endpoint count:** unchanged at 217. **Runtime deps:** four added, all lazy-loaded — `ai`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google`.

---

## v0.9.62

Multilingual Play Store release notes. `gpc changelog generate` now emits per-locale "What's new" text via `--target play-store --locales <csv|auto>`. The 500-character Play Store budget is checked per locale, non-source locales get a `[needs translation]` placeholder, and a new `--format prompt` emits a translation-ready LLM prompt — the bridge to opt-in AI translation in v0.9.63 (Vercel AI SDK) and `--apply` into draft releases in v0.9.64.

**New**

- feat(cli): `gpc changelog generate --target play-store --locales <csv|auto>` emits per-locale Play Store "What's new" text. Three formats (`md`, `json`, `prompt`) mirror the github target.
- feat(cli): `--locales auto` reads your live Play Store listing and returns every locale with an existing listing. Explicit CSV (`--locales en-US,fr-FR,de-DE`) stays offline, no API call.
- feat(core): `PlayStoreRenderer` plugged into the existing `Renderer` interface. New exports: `resolveLocales`, `renderPlayStore`, `buildLocaleBundle`, `PLAY_STORE_LIMIT` (500), plus `LocaleBundle` and `LocaleEntry` types.
- feat(cli): `--strict` extended in play-store mode — exits 1 if any locale overflows 500 chars. Overflows are collected into a full report, not fail-fast, so CI sees every problem in one run.

**Docs**

- docs: new guide page [Multilingual Release Notes](https://yasserstudio.github.io/gpc/guide/multilingual-release-notes).
- docs: `gpc changelog` reference updated with the `--target` / `--locales` flags and a Play Store target section.

---

## v0.9.61

Smarter changelog generation. `gpc changelog generate` reads your local git log, clusters related commits, lints subjects against project voice, and emits one of three outputs: canonical GitHub Release markdown, structured JSON, or a paste-ready prompt for Claude or ChatGPT. Pipe `gpc changelog generate | gh release create vX -F -` to ship a release end-to-end. The existing `gpc changelog` (read-only viewer) is unchanged — `generate` is a new subcommand under it.

This is the first release in a series ending with one-command commit→translated Play Store release notes (v0.9.62 adds `--target play-store`).

**New**

- feat(cli): `gpc changelog generate` — produces release notes from local git commits with smart clustering of related commits, jargon linting against project voice, and three output modes (`md`, `json`, `prompt`).
- feat(core): commit-clustering algorithm (Union-Find on file-path overlap + Jaccard keyword similarity + time proximity), headline scoring, revert-pair detection, fixup-commit merging, verb canonicalization.
- feat(cli): `--strict` flag escalates linter warnings to a non-zero exit code for CI enforcement.

**Docs**

- docs: new guide page [Generating Release Notes](https://yasserstudio.github.io/gpc/guide/changelog-generation) — full walkthrough including the LLM-prompt workflow.
- docs: `gpc changelog` reference page now documents both subcommands with options table and exit codes.

---

## v0.9.60

Smarter tab-completion. The bash, zsh, and fish scripts now fill in live values for `--profile`, `--app`, and `--track` at TAB time by consulting your config and the `gpc status` cache (no API calls, under 150ms cold). Homebrew installs the completion files automatically.

**New**

- feat(cli): tab-completion resolves `--profile`, `--app` / `--apps`, and `--track` to live values from your config and status cache.
- feat(cli): zsh completion rewritten to use real `_arguments` integration with helper functions (`_gpc_profiles`, `_gpc_packages`, `_gpc_tracks_for_app`).
- feat(homebrew): formula auto-installs bash/zsh/fish completions via `generate_completions_from_executable` — no manual `eval` step needed.

---

## v0.9.59

Hotfix for v0.9.58. `gpc vitals lmk` was returning 404 because the metric set name shipped with the wrong identifier. Caught by live smoke against `sfn-emploi` immediately after release; v0.9.59 is the corrected build, verified live.

**Fixed**

- fix(api): `lmkRateMetricSet` is the correct Google Play Developer Reporting API resource name (v0.9.58 used `lowMemoryKillerRateMetricSet`, which doesn't exist).
- fix(core): metric list aligned with Google's actual response shape — `userPerceivedLmkRate`, `userPerceivedLmkRate7dUserWeighted`, `userPerceivedLmkRate28dUserWeighted`, `distinctUsers`. (v0.9.58's bare `lmkRate*` variants were also wrong.)

---

## v0.9.58

QoL and discoverability release. Shell completion now introspects Commander's live command tree so new commands complete without generator edits, and constrained flag values surface via TAB. Also fixes `gpc vitals lmk`, which had been returning the wrong metric since it was first wired.

**Breaking**

- breaking(cli): `gpc vitals lmk` rewired to a different metric set. Prior to v0.9.58 it returned stuck-background-wakelock data due to a misconfiguration. v0.9.58 shipped with the wrong endpoint identifier and 404'd; **v0.9.59 is the working build** (returns `userPerceivedLmkRate` and weighted variants). Expect different values; the old output was mislabeled.

**New**

- feat(cli): shell completion walker replaces the hand-maintained command tree. `gpc completion bash|zsh|fish|powershell` now discovers every registered command (including plugin-registered ones) at runtime.
- feat(cli): completion scripts emit choice values for flags declared with `.choices()` in all four shells.
- feat(cli): `gpc vitals compare <metric>` and `gpc vitals watch --metric <name>` accept `wakeup`, `lmk`, `error-count`.
- feat(api): LMK metric set added to `VitalsMetricSet` (corrected in v0.9.59 to `lmkRateMetricSet`).

**Fixed**

- fix(cli): `THRESHOLD_CONFIG_KEYS.lmk` corrected from `stuckWakelockRate` to `lmkRate`.

---

## v0.9.57

API correctness pass. Fixed `apprecovery.cancel`/`.deploy` URL (singular → plural), `dataSafety.update` verb (PUT → POST), removed phantom `dataSafety.get`. Added OTP offer `activateOffer`/`deactivateOffer`. New `gpc vitals error-count` command. Full type completeness audit: `AppLevelPermission`, `DeveloperLevelPermission` (`_GLOBAL` suffixes), `SubscriptionState`, `OneTimeOfferState`, `OneTimeProductAvailability`.

**217 API endpoints · 1,866 tests**

---

## v0.9.56

First Android publishing CLI with Managed Google Play support. Private app publishing via the [Play Custom App Publishing API](https://developers.google.com/android/work/play/custom-app-api).

**New**

- feat(cli): `gpc enterprise publish <bundle>` — publish a private app to Managed Google Play in one command. Creates the custom app, uploads the bundle, returns the assigned package name.
- feat(cli): `gpc enterprise create --bundle <path>` — explicit-arg version of publish
- feat(cli): repeatable `--org-id` / `--org-name` flags for target enterprise organizations
- feat(cli): permanent-private confirmation prompt before create/publish (skip with `--yes`)
- feat(cli): `gpc doctor` now probes the Play Custom App Publishing API and flags missing permissions
- feat(docs): new guide `apps/docs/guide/enterprise-publishing.md` — full walkthrough from account setup to CI/CD
- feat(api): `HttpClient.uploadCustomApp<T>` — multipart resumable upload for the Custom App API
- feat(api): `ResumableUploadOptions.initialMetadata` — optional JSON metadata in the resumable session-initiation POST

**Fixed**

- fix(enterprise): the entire `gpc enterprise` command was fiction before this release. It called nonexistent URLs, missed the required multipart binary upload, and documented the wrong parameter (`--org` was never a Workspace org ID, it was always a developer account ID). All of this is now correct.

**Deprecated**

- `gpc enterprise --org` renamed to `--account`. `--org` still works in v0.9.56 with a deprecation warning on every use. Will be removed in a future version.

**Removed**

- `gpc enterprise list` — Google's Play Custom App Publishing API has no list method. Use `gpc apps list` instead; private apps appear in your regular developer account.

**Actual new tests:** 10 → total 1,892

---

## v0.9.55

> [!NOTE]
> v0.9.55 shipped 2026-04-09 but was not added to this root CHANGELOG at the time. See `packages/*/CHANGELOG.md` for per-package notes. This gap will be backfilled in a future housekeeping pass.

---

## v0.9.54

API audit, preflight hardening, and new resources.

- fix(api): OTP offer URLs now use correct `/purchaseOptions/{id}/offers/` path
- fix(api): `onetimeproducts.create` uses PATCH + `allowMissing=true` (official API has no POST create)
- fix(api): removed phantom endpoints (`refundSubscriptionV2`, `users.get`, standalone `purchaseOptions`)
- fix(core): `getUser` paginates all pages; OTP offer update mask excludes path params; manifest parser extracts compiled primitives; AAB reader .so stream early destroy
- feat(preflight): 16KB page size alignment scanner (ELF LOAD segment check, `pageSizeCompat` downgrade)
- feat(preflight): exported-without-permission scanner
- feat(api): OTP offer batch ops (`cancelOffer`, `batchGetOffers`, `batchUpdateOffers`, `batchUpdateOfferStates`, `batchDeleteOffers`)
- feat(api): OTP purchase option batch ops (`batchDeletePurchaseOptions`, `batchUpdatePurchaseOptionStates`)
- feat(api): subscription offers `batchGet` + `batchUpdateStates` CLI commands
- feat(api): `edits.testers.patch`, `inappproducts.patch`
- feat(api): `systemApks` resource (create, list, get, download)

**Actual new tests:** 5 -> total 1,874

---

## v0.9.53

Preflight scanner reliability on Flutter and large AABs, plus batch price migration API.

- fix(core): preflight manifest parser no longer overflows on large AABs (aligned protobuf schema with official AAPT2 Resources.proto, omitted SourcePosition to avoid wire type mismatch)
- fix(core): preflight attribute lookup is now name-based instead of resource ID-based (resource IDs vary across AAPT2/AGP versions, eliminating false positives for `exported`, `versionCode`, `usesCleartextTraffic`, `debuggable`, `foregroundServiceType`)
- feat(api): `subscriptions.batchMigratePrices` for batch base plan price migration (up to 100 per request)

**Actual new tests:** 6 -> total 1,869

---

## v0.9.52

Fix for rejected app workflow discovered during live testing.

- fix(core): skip `edits.validate` when `--changes-not-sent-for-review` is set (validate endpoint rejects the flag)
- fix(cli): `gpc publish --dry-run` now passes `--mapping-type`, `--device-tier-config`, and commit flags
- fix(core): `importTestersFromCsv` now accepts and passes `commitOptions` through
- fix(api): `expansionFiles.upload` validates API response

**Actual new tests:** 3 -> total 1,863

---

## v0.9.51

API completeness: missing Google Play API parameters and new resources.

- feat(api): `changesNotSentForReview` + `changesInReviewBehavior` on `edits.commit` (fixes rejected app uploads)
- feat(api): `deobfuscationFileType` param on deobfuscation upload (proguard or nativeCode)
- feat(api): `deviceTierConfigId` on bundle upload
- feat(api): `allowMissing` + `latencyTolerance` on subscription/OTP/offer patch endpoints
- feat(api): `pageSize` / `pageToken` on `oneTimeProducts.list`
- feat(api): `startIndex` on `reviews.list`
- feat(api): `edits.expansionfiles` resource (get, update, patch, upload) for legacy OBB files
- feat(api): configurable `regionsVersion` on all monetization create endpoints
- feat(api): `regionsVersion` + `latencyTolerance` on `basePlans.migratePrices` body
- feat(api): `countryTargeting` on `Release` type
- feat(cli): `--changes-not-sent-for-review` and `--error-if-in-review` flags on all edit-committing commands
- feat(cli): `--mapping-type` and `--device-tier-config` flags on upload/publish
- fix(api): `ProductUpdateLatencyTolerance` union type replaces bare string
- fix(api): `MutationOptions` type + `applyMutationOptions` helper (deduplicated)
- fix(api): `DEFAULT_REGIONS_VERSION` constant (was hardcoded 8x)
- fix(cli): `buildCommitOptions` extracted to shared module (was duplicated 6x)

**Actual new tests:** 15 -> total 1,860

---

## v0.9.50

Security hardening, supply chain protection.

- ci: Socket.dev supply chain scanning blocks PRs with critical alerts
- ci: all GitHub Actions pinned to commit SHAs across 6 workflows
- ci: production dependency audit runs on every pull request
- ci: SBOM (CycloneDX) generated and archived on every npm release
- ci: Socket Security added as required status check
- feat: `socket.yml` config for malware, typosquat, and install script detection
- feat: `pnpm audit` and `pnpm security:check` scripts for local security review
- feat: `min-release-age=7` blocks packages published less than 7 days ago
- fix(cli): `gpc docs` now covers all 70 documentation topics (was 12)
- docs: 12-layer supply chain protection table in security docs
- docs: CODEOWNERS expanded for security-sensitive paths

---

## v0.9.49

Developer verification awareness, copy alignment.

- feat(cli): `gpc verify` — Android developer verification status, enforcement deadlines, resources
- feat(doctor): verification enforcement deadline warning (BR, ID, SG, TH)
- feat(status): verification reminder footer in table output
- feat(preflight): post-scan reminder about app registration requirements
- docs: developer verification guide, consistent "free to use" copy
- chore: pnpm 9.15.9 → 10.33.0

---

## v0.9.48

Onboarding polish, safety confirmations, pager for long lists.

- fix(cli): `--status draft` now reflected in dry-run preview (Bug AE)
- feat(cli): confirmation prompts on subscription cancel, revoke, cancel-v2
- feat(doctor): `--fix` expanded — version suggests update, auth guides to login, config-keys auto-removes unknown keys
- feat(auth): `setup-gcp --key` validates SA JSON, auto-authenticates, saves to config
- feat(cli): pager for tracks list, releases status, subscriptions list, audit list

---

## v0.9.47

API completeness, bug fixes, RTDN, rate limiter rewrite.

### Bug Fixes

- fix(cli): `gpc changelog --version` renamed to `--tag` — Commander.js global `--version` flag conflict (Bug AC)
- fix(api): `gpc releases upload app.apk` now uses `edits.apks.upload` endpoint — was sending APKs to bundles endpoint (Bug AD)
- fix(preflight): `gpc preflight app.apk` now supports APK files — reads manifest from root instead of `base/manifest/` (Bug AD)
- fix(cli): `gpc vitals crashes/anr/wakeup/lmk` and `gpc anomalies list` gracefully degrade on 403 when Reporting API disabled (Bug Q)
- fix(status): `--watch` interval validation now exits code 2 (usage error), consistent with `--days`

### New Commands

- feat(cli): `gpc rtdn status` — check Real-Time Developer Notification topic configuration
- feat(cli): `gpc rtdn decode <payload>` — decode base64 Pub/Sub notification payloads
- feat(cli): `gpc rtdn test` — guidance for testing RTDN setup

### New Features

- feat(api): `edits.apks.upload` and `edits.apks.list` — APK upload support alongside AAB
- feat(releases): `--status draft` flag on `gpc releases upload` and `gpc releases promote`
- feat(reviews): `--all` auto-pagination fetches all review pages
- feat(reviews): 350-character reply validation before API call
- feat(purchases): `--type` flag on `gpc purchases voided` — include subscription voids (type=1)
- feat(purchases): `--include-partial-refunds` flag for quantity-based partial refunds
- feat(doctor): developer ID format validation check
- feat(releases): concurrent Play Console edit warning on upload

### API Client — 10 New Batch Endpoints

- feat(api): `oneTimeProducts.batchGet`, `batchUpdate`, `batchDelete`
- feat(api): `subscriptions.batchUpdateBasePlanStates`
- feat(api): `subscriptions.offers.batchGet`, `batchUpdate`, `batchUpdateStates`

### Rate Limiter Rewrite

- refactor(api): 6-bucket rate limiter matching Google's actual quota model (3,000 queries/min each)
- refactor(api): all API calls automatically rate-limited by resource type (was 5 of 204 endpoints)

### Spec Alignment

- feat(validate): `qa` track added to standard tracks
- feat(validate): `google_play_games_pc:` form factor tracks added
- fix(api): `?uploadType=media` query param on simple uploads
- feat(api): `VoidedPurchase` type — added `kind` and `voidedQuantity` fields
- feat(api): `ApksListResponse` type added

**Actual new tests:** 11 → total 1,845

---

## v0.9.46

Deep code review, error handling overhaul, doctor enhancements, API catch-up.

### Error Handling Overhaul

- fix(cli): removed 210 `process.exit()` calls across 39 command files — all errors now propagate to global `handleCliError` for consistent formatting, JSON mode support, and plugin hook compatibility
- fix(cli): `resolvePackageName`, `readJsonFile`, `requireOption`, `requireConfirm` throw typed errors instead of calling `process.exit` directly
- feat(cli): error handler supports `silent` flag for user-aborted operations

### `gpc update` Fixes

- fix: GitHub API 403 rate limit distinguished from genuine forbidden (checks `x-ratelimit-remaining` header)
- fix: binary download sends auth headers via `githubDownloadHeaders()`
- feat: `GITHUB_TOKEN` fallback (standard CI env var) in addition to `GPC_GITHUB_TOKEN`
- fix: download URLs no longer receive API-specific `Accept` header
- fix: stale `.gpc-old-*` files cleaned up before binary update (Windows)
- fix: `process.exit(1)` in 3 places replaced with thrown typed errors

### `gpc doctor` Enhancements

- feat: GPC version check (npm registry, shows "up to date" or "update available")
- feat: HTTPS connectivity probe (TLS handshake to API endpoints, with latency)
- feat: app access verification (`edits.insert` + `edits.delete` on configured app)
- feat: service account key age warning (>90 days)
- feat: conflicting credential sources detection
- feat: config unknown keys validation (catches typos in `.gpcrc.json`)
- feat: token cache health check (fixable via `--fix`)
- feat: disk space check (warns below 100MB)
- feat: CI environment detection (GitHub Actions, GitLab CI, Bitbucket, CircleCI, Jenkins, Azure)
- feat: DNS results include latency, unique names for JSON output
- fix: API connectivity error message includes actual error details
- fix: `applyFix` uses structured `fixData` instead of parsing suggestion text
- fix: summary line symbols colored
- fix: `process.exit(1)` replaced with `process.exitCode`

### `gpc status` Fixes

- fix: deduplicated `relativeTime` (exported from core, imported in CLI)
- fix: `--since-last` diff embedded in JSON output (was appended as text)
- fix: version diff uses production track (was `releases[0]`)
- fix: watch loop SIGINT handler no longer calls `process.exit(0)`
- feat: validation errors throw typed errors for JSON mode

### Auth & First-Time Experience

- fix: `auth login` verifies token on save, outputs structured JSON in `--json` mode
- fix: `auth status/whoami/token/switch` errors propagate to global handler (were caught and discarded)
- fix: `auth logout` deletes config key (was setting empty string), supports `--profile`
- fix: SA paths resolved to absolute on save (prevents CWD-dependent config)
- fix: first-run banner suppressed on setup commands (config, auth, quickstart, doctor)
- feat: `deleteConfigValue` added to `@gpc-cli/config`

### API Client — New Endpoints

- feat: `releases.list` — release lifecycle states (DRAFT, IN_REVIEW, PUBLISHED)
- feat: `tracks.patch` — partial track updates
- feat: `subscriptions.batchGet` — batch subscription reads
- feat: `subscriptions.batchUpdate` — batch subscription updates
- feat: `purchases.acknowledgeSubscription` — v1 subscription acknowledge
- feat: `inappproducts.batchDelete` — batch IAP deletion
- feat: new types: `ReleaseSummary`, `ReleasesListResponse`, batch request/response types

### Other Fixes

- fix(auth): token cache only `chmod`s directory on creation (was every write)
- fix(core): `computeStatusDiff` uses production track for version comparison

**204 API endpoints · 1,834 tests**

---

## v0.9.45

Code review, API catch-up, and 3 pre-release bug fixes.

- fix: `gpc changelog` crash on invocation (missing config init), exit code 4 on API errors, `--limit` validation
- fix: `gpc preflight` AAB manifest parsing (ESM/CJS interop, broadened fallback)
- fix: image export HTTP response validation, redaction of non-string values, train exit code 6, profile resolution, `path.dirname()` for train state, Games API URL encoding
- fix: `getProductV2` corrected to v2 API path, `orders:batchGet` casing, `Order.orderHistory` type
- security: plugin trust explicit allowlist (module-level constant)
- feat: `gpc orders get`, `gpc orders batch-get` (Orders API, May 2025)
- feat: `gpc purchases product get-v2`, `subscription cancel-v2`, `subscription defer-v2`
- feat: expanded `SubscriptionPurchaseV2` (13 new fields), batch order validation
- fix: removed incorrect deprecation warnings from v1 cancel/defer (not deprecated per Google's May 2025 notice)

**192 API endpoints · 1,757 tests**

---

## v0.9.44

Changelog command and preflight fix.

- feat: `gpc changelog` — view release history from the terminal (table, detail, JSON). No auth required — uses public GitHub Releases API.
- fix: `gpc preflight` no longer crashes on large/complex AABs — graceful fallback when manifest cannot be parsed, skips manifest scanners, runs all others.

---

## v0.9.43

Upload fix and enhanced error messages.

- fix: **resumable uploads now work** — Node.js `fetch` was following HTTP 308 as a redirect (RFC 7238), breaking Google's "Resume Incomplete" protocol on every chunked upload. Added `X-GUploader-No-308` header (same fix as Google's official Go client library).
- fix: upload completion detection — when the final chunk response is lost to a timeout, GPC queries the server to confirm and recover the bundle resource
- fix: upload progress queries now have a 30-second timeout (were unbounded)
- fix: malformed server responses during upload no longer crash with a raw `SyntaxError`
- feat: 12 smart error messages for common API failures — duplicate version code, version code too low, package mismatch, app not found, insufficient permissions, edit conflict, bundle too large, invalid bundle, track not found, release notes too long, rollout already completed, edit expired. Each with a clear message and actionable fix commands.

---

## v0.9.42

Upload fix (partial — root cause found in v0.9.43).

- fix: upload completion detection recovery and post-loop server verification
- fix: 30-second timeouts on upload progress queries
- fix: safe JSON parsing for malformed server responses

---

## v0.9.41

Bug fixes, code quality, and zero open bugs.

- fix: `gpc vitals lmk` and `gpc vitals memory` — 400 INVALID_ARGUMENT (metric field names were wrong since v0.9.36)
- fix: `gpc releases notes get` — now shows notes for completed releases (fallback to raw track data)
- fix: `gpc subscriptions list` — shows "No subscriptions found." when empty instead of blank output
- fix: Image upload warnings use `process.emitWarning` instead of `console.warn` in library code
- refactor: extracted `resolvePackageName` and `getClient` to shared utility across 21 CLI command files (-183 lines)

---

## v0.9.40

Bug fixes from v0.9.39 live testing.

- fix: `gpc init --ci-template` renamed from `--ci` to avoid collision with global `--ci` flag
- fix: `gpc feedback --print` showed `[object Object]` for audit log command args
- fix: `gpc releases promote --notes` + `--copy-notes-from` now exits 2 as mutually exclusive

---

## v0.9.39

Preflight compliance scanner, new commands, status improvements, and bug fixes.

- feat: `gpc preflight` — scan your AAB against Google Play policies before uploading (9 scanners, offline, no external tools)
- feat: `gpc preflight manifest` — target SDK, debuggable, testOnly, cleartext, missing exported, foreground service types
- feat: `gpc preflight permissions` — 18 restricted permissions with policy URLs
- feat: `gpc preflight metadata` — store listing character limits, screenshots, privacy policy URL
- feat: `gpc preflight codescan` — hardcoded secrets, non-Play billing SDKs, tracking SDKs
- feat: 64-bit native library compliance, policy heuristics, app size analysis
- feat: `.preflightrc.json` for custom thresholds, allowed permissions, disabled rules, severity overrides
- feat: `--fail-on <severity>` for CI gating (exit code 6 on threshold breach)
- feat: `gpc init` — scaffold project config, metadata directory, and CI templates in one command
- feat: `gpc diff` — read-only preview of release state, track-to-track comparison, local vs remote metadata
- feat: `gpc releases count` — aggregate release stats per track with status breakdown
- feat: `--copy-notes-from <track>` on `gpc releases upload` and `gpc releases promote`
- feat: `gpc status --review-days` — configurable reviews window (was hardcoded to 30 days)
- feat: `gpc status --threshold crashes=1.5,anr=0.5` — one-off threshold overrides from CLI
- feat: `gpc status --watch` now shows elapsed time with live countdown
- feat: `gpc feedback` now includes recent commands, shell info, CI detection, and `--print` flag
- feat: `gpc releases promote` auto-retries on 409 Conflict (stale edit recovery)
- fix: `gpc diff --from/--to` would crash on track-to-track comparison
- fix: `--review-days` accepted invalid values

---

## v0.9.38

- feat: Google-recommended resumable upload protocol (8 MB chunks, auto-resume, real-time progress bar)
- fix: Upload file size limits corrected to Google's API limits (2 GB AAB, 1 GB APK)
- fix: HTTP 408 now retried; default max retries raised to 5
- feat: Reporting API rate limiting (10 queries/sec)
- feat: Edit session expiry warning
- fix: `gpc quickstart` exits 1 on Homebrew/binary installs (Bug M)
- fix: `gpc vitals lmk` / `memory` 400 INVALID_ARGUMENT (Bug H)
- fix: `gpc vitals crashes/anr` table headers showed indices instead of names (Bug T)
- fix: `gpc vitals startup` missing `startType` dimension (Bug U)
- fix: `gpc pricing convert` raw 400 on apps without monetization (Bug R)
- 1,566 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.37...v0.9.38)

---

## v0.9.37

- security: `gpc plugins install/uninstall` — execSync → spawnSync (no shell injection)
- fix: PlayApiError rename (was ApiError, naming collision)
- fix: runWatchLoop throws instead of process.exit(2)
- fix: workspace:\* lockfile consistency
- 1,555 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.36...v0.9.37)

---

## v0.9.36

- fix: `gpc vitals lmk` 400 INVALID_ARGUMENT (Bug H)
- fix: `gpc quickstart` exit 1 from --quiet in doctor spawn (Bug M)
- security: `sendNotification` execSync → execFile (Bug N)
- fix: `gpc quota usage` [object Object] (Bug O)
- 1,551 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.35...v0.9.36)

---

## v0.9.35

- feat: Terminal UX (dynamic table width, bold headers, spinner)
- feat: Onboarding wizard, `gpc quickstart`, `gpc auth login` interactive
- feat: `gpc listings lint/analyze/push` preflight, `gpc grants`, `gpc train`, `gpc quota`
- feat: `gpc reviews analyze`, `gpc vitals compare-versions`, `gpc vitals watch --auto-halt-rollout`
- feat: `gpc subscriptions analytics`, `gpc games`, `gpc enterprise`
- fix: Bugs I/J/K/L
- 1,536 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.34...v0.9.35)

---

## v0.9.34

- feat: Color output (✓/✗/⚠), onboarding (first-run banner, auth error hints)
- feat: `gpc reviews reply`, `gpc anomalies list`, `gpc vitals wakeup`, `gpc vitals lmk`
- fix: Bug F (iap batch-get deprecation), Bug G (migrate fastlane overwrite guard)
- 1,504 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.33...v0.9.34)

---

## v0.9.33

- fix: `gpc version --json` (Bug D), `GPC_DEBUG=1` argv mutation (Bug E)
- docs: Product name "GPC — Google Play Console CLI" across all surfaces
- 1,467 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.32...v0.9.33)

---

## v0.9.32

- feat: Live upload progress bar, `gpc releases notes get`, `--vitals-gate`, "Did you mean?" suggestions
- feat: `gpc version --json`, `gpc cache`, `gpc auth token`, `gpc feedback`
- feat: `GPC_DEBUG`/`GPC_NO_COLOR` env vars, release notes 500-char warning
- fix: 5 bug fixes
- 1,461 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.31...v0.9.32)

---

## v0.9.31

- feat: Live binary download progress bar for `gpc update`
- fix: Silence npm/brew stdout in JSON mode, skip passive update check on `gpc update`
- 1,453 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.30...v0.9.31)

---

## v0.9.30

- feat: `gpc update` self-update command (npm/Homebrew/binary, SHA-256 checksums, `--check` for CI)
- 1,453 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.29...v0.9.30)

---

## v0.9.29

- fix(releases): --rollout validation, notes set error, file-exists guard, rollout % display
- fix(status): --sections cache filter, --days validation, --watch+--since-last warning, relative timestamps
- feat(docs): `gpc docs [topic]` routing
- 1,420 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.28...v0.9.29)

---

## v0.9.28

- fix: `gpc audit clear --dry-run` no longer deletes entries — global `--dry-run` was consumed at the root program level before the subcommand action ran, so `options.dryRun` was always `undefined`. Entries were deleted even when `--dry-run` was passed. Same root cause as the `gpc doctor --json` bug fixed in v0.9.25.
- 1,392 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.27...v0.9.28)

---

## v0.9.27

- fix: `gpc status --sections <list>` now filters output — previously the API calls were correctly skipped but all three sections (RELEASES, VITALS, REVIEWS) still rendered in the terminal and JSON output. Now only the requested sections appear.
- 1,391 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.26...v0.9.27)

---

## v0.9.26

Eight `gpc status` quality-of-life improvements.

- feat: trend arrows ↑↓ on vitals — compare current crash/ANR rate vs prior period at a glance
- feat: `--format summary` — one-liner output for shell prompts and post-deploy hooks
- feat: `--sections <list>` — skip API calls for excluded sections (releases/vitals/reviews)
- feat: `--watch [N]` — real polling loop with ANSI clear, Ctrl+C to stop, 10s minimum, 30s default
- feat: `--since-last` — diff mode showing version/crash/ANR/rating deltas vs last cached run
- feat: `--all-apps` — run status across all configured app profiles (max 5)
- feat: `--notify` — desktop notification on threshold breach/clear; CI-aware skip
- fix: unknown vitals/reviews show `—` instead of `?`/`n/a`; "No vitals data available" message when all absent
- 1,388 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.25...v0.9.26)

---

## v0.9.25

Five bugs fixed — including a critical one that prevented every upload from completing.

- fix: `gpc publish` / `gpc releases upload` always threw "Upload succeeded but no bundle data returned" — Google Play API returns `Bundle` directly, not `{ bundle: Bundle }`. The client was reading `data.bundle` (always `undefined`) even when the file uploaded successfully.
- fix: `gpc doctor --json` always output human-readable text — global `-j, --json` on the root program was consumed before the subcommand action ran
- fix: `gpc status --days N` and `gpc vitals compare --days N` used the wrong date window — Commander passes the option default as the radix to `parseInt`, causing `parseInt("7", 7)` = NaN and `parseInt("14", 7)` = 11
- fix: `gpc validate` table output showed raw JSON — `checks[]` was passed directly to `formatOutput`; now flattens to check/passed/message rows
- fix: `--output junit` testcase `name` attribute showed `-` placeholder for releases — loop now skips `""` and `"-"` sentinel values and falls through to `track`, `versionCode`, etc.
- 1,358 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.24...v0.9.25)

---

## v0.9.24

- feat: `gpc status` — unified app health snapshot: releases, vitals, and reviews in one command. Six parallel API calls, 1-hour cache, `--cached` / `--refresh` / `--days` flags, exit code 6 on vitals threshold breach
- feat: `gpc config init` — guided wizard with auth method selection, SA file validation with retry, package name format check, post-init summary
- feat: `gpc migrate fastlane --dry-run` — preview migration plan without writing any files
- feat: `gpc migrate fastlane` conflict detection — warns before overwriting an existing `.gpcrc.json`
- fix: `gpc migrate fastlane` rollout mapping — `supply(rollout: "0.1")` now correctly maps to `gpc releases upload --rollout 10` (was `releases promote`)
- fix: `gpc migrate fastlane` parse warnings — complex Ruby constructs (begin/rescue/if/unless) now surface a warning instead of producing silent incomplete lane detection
- fix: `gpc validate` warnings surfaced — file-size warnings now included in `ValidateResult.warnings` and shown to the user
- fix: `gpc publish` rollout guard — rejects non-finite and out-of-range rollout values (< 1 or > 100) with exit code 2
- fix: `gpc doctor` package name format — validates Android naming rules and reports as a check
- fix: git release notes truncation — `generateNotesFromGit` now returns `truncated: boolean`; CLI warns to stderr when notes were trimmed
- 1,355 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.23...v0.9.24)

---

## v0.9.23

- feat: `gpc bundle analyze` and `gpc bundle compare` — zero-dependency AAB/APK size breakdown by module and category, with `--threshold` CI gate (exit code 6 on breach)
- fix: `gpc vitals compare` date overlap — non-overlapping date ranges prevent `start_time must be earlier than end_time` API errors
- feat: `--dry-run` on 4 more commands — `tracks create`, `tracks update`, `device-tiers create`, and `internal-sharing upload`
- fix: exit code consistency — `data-safety get/export` and `reports download financial/stats` now exit 2 (usage error) instead of 1
- 1,299 tests

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.22...v0.9.23)

---

## v0.9.22

- feat: table flattening audit — flat readable columns for 7 more commands
- feat: audit log querying — `gpc audit list`, `search`, `clear` commands
- feat: persistent vitals thresholds — config-based threshold checks without CLI flags
- feat: batch IAP commands — `gpc iap batch-get` and `batch-update`
- fix: vitals end-date freshness — cap to yesterday (API data ~1 day lag)

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.21...v0.9.22)

---

## v0.9.21

Vitals query fix, reports GCS limitation, purchase-options redirect, table and JUnit fixes.

- fix: vitals crashes/anr always include `timelineSpec` (defaults to 30 days), use per-metric-set metrics
- fix: reports list/download show GCS limitation messages (financial/stats reports are delivered via Google Cloud Storage)
- fix: purchase-options commands redirect to `otp offers` (correct sub-resource path)
- fix: pricing convert extracts `units`/`nanos`/`currencyCode` from Money object
- fix: subscriptions get handles array-format listings for language codes
- fix: generated-apks flattens nested objects into readable table columns
- fix: JUnit testcase names use fallback chain (`productId`, `region`, `languageCode`, `item-N`) instead of raw JSON

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.20...v0.9.21)

---

## v0.9.20

Vitals API fix, upload timeout auto-scaling, empty output messages, table formatting, HTML error sanitization.

- fix: correct vitals metric set names (`crashRateMetricSet`, not `vitals.crashrate`) — fixes 404 against real API
- fix: auto-scale upload timeout based on file size (30s + 1s/MB), add `--timeout` flag and `GPC_UPLOAD_TIMEOUT` env var
- fix: strip HTML tags from API error responses
- fix: `data-safety get` shows clear error (no GET endpoint in Google Play API)
- fix: `listings push --dry-run` no longer says "Listings pushed"
- fix: `recovery list` requires `--version-code`
- fix: empty result messages for `otp list`, `testers list`, `device-tiers list`, `listings availability`, `vitals errors search`, vitals metrics
- fix: flatten table output for `subscriptions get`, `subscriptions offers list`, `pricing convert`

[Full Changelog](https://github.com/yasserstudio/gpc/compare/v0.9.19...v0.9.20)

---

## v0.9.19

OTP parity fixes, diff commands, and table UX improvements.

- fix: `otp update` and `otp offers update` now include `regionsVersion.version=2022/02` and auto-derived `updateMask`, matching the subscription fix from v0.9.18
- fix: table and markdown cells wider than 60 characters are truncated with `...`
- fix: `subscriptions list` and `otp list` show readable flat summaries (productId, counts, state) in table/markdown output instead of nested JSON blobs
- fix: JSON file read errors now include the filename in the error message
- feat: `gpc releases diff` — compare releases between two tracks (`--from internal --to production`)
- feat: `gpc subscriptions diff` — compare a local JSON file against the remote subscription state
- feat: `gpc otp diff` — compare a local JSON file against the remote one-time product state
- test: 1,271 tests

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.18...v0.9.19

## v0.9.18

- fix: `subscriptions update` and `offers update` now always include the `regionsVersion.version=2022/02` query param, matching the existing create behavior
- fix: auto-derive `updateMask` for subscription updates from provided fields
- fix: table and markdown output formatters now render nested objects as JSON instead of displaying `[object Object]`

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.17...v0.9.18

## v0.9.17

- fix: subscriptions create validation — auto-add `regionsVersion.version` query param, strip output-only fields (`state`, `archived`), auto-prefix `prorationMode` enum values
- fix: one-time products create — add missing `regionsVersion.version` query param
- feat: client-side validation — benefits max 4, description max 80 chars, `gracePeriodDuration` + `accountHoldDuration` sum P30D–P60D, `Money.units` coerced to string
- feat: `subscriptions create --activate` — auto-activate DRAFT base plans after creation
- feat: empty result messages for `reviews list` and `vitals overview`
- test: 1,262 tests

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.16...v0.9.17

## v0.9.16

- fix: `subscriptions create` — `productId` and `offerId` now correctly passed as query parameters when creating subscriptions and offers

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.15...v0.9.16

## v0.9.15

Five bugs found during live testing.

- fix: `--output` flag ignored — table, yaml, markdown, and junit output formats now work correctly
- fix: `recovery list` used POST instead of GET — corrected HTTP method, added `--version-code` filter
- fix: `iap list/get` used deprecated API — migrated to oneTimeProducts API (inappproducts endpoint deprecated, shutdown Aug 2027)
- fix: vitals errors/anomalies missing OAuth scope — auth now requests `playdeveloperreporting` scope alongside `androidpublisher`
- fix: `data-safety get/update` used edits workflow — data safety API calls no longer require edit insert/commit
- fix: missing query params — added `productId` for subscriptions.create, `offerId` for createOffer, `regionsVersion` for update/updateOffer, `autoConvertMissingPrices`/`allowMissing` for inappproducts
- test: 1,262 tests (up from 1,255)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.14...v0.9.15

## v0.9.14

- fix: subscriptions API paths — removed incorrect `/monetization/` segment from all 17 subscription endpoint paths (list, get, create, update, delete, basePlans, offers)
- fix: convertRegionPrices path — corrected from `/monetization/convertRegionPrices` to `/pricing:convertRegionPrices`
- docs: troubleshooting for enabling the Play Developer Reporting API (required for vitals commands)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.13...v0.9.14

## v0.9.13

- feat: `gpc install-skills` — interactive wizard for installing agent skills (pick skills, target agents, review security, install)
- ci: updated Homebrew formula to v0.9.13 with standalone binaries for all 5 platforms
- docs: consistency pass — all version, endpoint, and test count references aligned

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.12...v0.9.13

## v0.9.12

Pre-1.0 hardening release.

- feat: input validation at core layer for package names, SKUs, version codes, language codes, and track names
- fix: security hardening — aligned sensitive key redaction (23 field patterns), error message truncation to prevent key leakage
- test: 1,255 tests (up from 932) — added API coverage, credential security, redaction, error codes, help consistency, e2e tests
- perf: CLI cold start under 300ms, command latency sub-millisecond
- ci: license compliance checker for all production dependencies
- ci: release workflow with pre-publish dry-run, npm provenance, post-publish verification
- docs: tracks command page, interactive mode and dry-run guides

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.11...v0.9.12

## v0.9.11

- docs: new pages for agent skills, troubleshooting, FAQ, changelog
- feat: enhanced `gpc doctor` with additional environment checks
- fix: CLI help text improvements across all commands

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.10...v0.9.11

## v0.9.10

- fix: improved error messages with actionable suggestions for common failures
- fix: polished help text and command descriptions
- feat: enhanced `gpc doctor` output with more diagnostic checks

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.9...v0.9.10

## v0.9.9

The final pre-launch release — full API coverage, CLI polish, and migration tooling.

- feat: custom track management — create and update tracks with `gpc tracks create/update`
- feat: externally hosted APKs — `gpc releases upload-external` for self-hosted distribution
- feat: purchase options — list, create, activate, and deactivate purchase options
- feat: IAP batch sync — batch update in-app products with automatic chunking and serial fallback
- feat: JUnit XML output — `--output junit` for CI test result integration
- feat: progress spinners on uploads, sync, and push operations
- feat: bulk image export — `gpc listings images export` downloads all screenshots by language
- feat: Fastlane migration wizard — `gpc migrate fastlane` detects your setup and generates a migration plan
- feat: shell completion for all 30+ command groups including nested subcommands
- feat: `--ci` flag for CI mode (JSON output, no prompts, no color)
- feat: `--json` shorthand for `--output json`
- feat: "did you mean?" typo suggestions on unknown commands
- fix: typed errors with actionable suggestions across all commands
- test: 932 tests (up from 843)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.8...v0.9.9

## v0.9.8

Complete API coverage and production readiness — the last feature release before 1.0.0.

- feat: device tier targeting — create, list, and inspect device capability configs
- feat: internal app sharing — upload builds for review-free QA distribution
- feat: download device-specific APKs from app bundles
- feat: one-time products API (alias `otp`) — the modern replacement for legacy in-app products, with offers support
- feat: create recovery actions and add targeting rules (completes the recovery module)
- feat: pagination (`--limit`, `--next-page`) on all list commands
- feat: `--dry-run` on `apps update`
- fix: `--yes` flag now works correctly on recovery cancel and deploy
- test: 843 tests (up from 778)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.7...v0.9.8

## v0.9.7

New API coverage, webhooks, and developer experience improvements.

- feat: app recovery actions — list, cancel, and deploy recovery actions
- feat: data safety declarations — view, update, and export data safety info
- feat: external transactions for alternative billing — create, get, and refund
- feat: listings diff — compare local metadata against the Play Store
- feat: sort any list command with `--sort <field>`
- feat: generate release notes from git history with `--notes-from-git`
- feat: webhook notifications on command completion with `--notify` (Slack, Discord, custom)
- feat: fish and PowerShell shell completions
- feat: clearer error messages with actionable fix suggestions across all commands
- docs: standalone SDK usage guides for the API and auth packages

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.6...v0.9.7

## v0.9.6

Enhanced developer experience and testing stability.

- feat: enhanced `--dry-run` for `releases upload` and `publish` — validates file, queries current track state, shows planned changes
- feat: auto-update checker — non-blocking npm registry check on startup with 24h cache
- test: 88 new edge case tests (597 → 685) across core, api, and auth packages

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.5...v0.9.6

## v0.9.5

Security hardening, input validation, and bug fixes across all packages.

- fix: prevent prototype pollution in config writer — validates keys against `__proto__`, `constructor`, `prototype`
- fix: path traversal protection for Fastlane directory reads
- fix: rate limiter token count recalculates based on actual elapsed time after wait
- fix: image and deobfuscation uploads now verify API returned valid data
- fix: `updateMask` URL encoding uses `URLSearchParams` for spec compliance
- fix: user cancellation exits with code 1 instead of 0
- fix: removed duplicate `--dry-run` options shadowing global flag in `listings push` and `iap sync`
- fix: IAP sync produces clear error on invalid JSON files
- fix: ADC tokens now cached via `acquireToken` for consistency with service accounts
- fix: rollout percentage validation in `promote` and `rollout update` (must be 0–1)
- fix: config loader properly deletes unsafe keys instead of setting to `undefined`

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.4...v0.9.5

## v0.9.4

First release published to npm. Install with `npm install -g @gpc-cli/cli`.

- perf: in-memory token caching with mutex — eliminates redundant JWT signing on concurrent requests
- perf: smart 401-specific token refresh — only re-fetches on auth failures, not on retries
- perf: HTTP compression (`gzip`) and connection keep-alive for faster API calls
- perf: parallel pagination — fetch multiple pages concurrently
- perf: async config discovery and cached `homedir()` — faster CLI startup
- fix: resolved all lint and typecheck errors across all packages
- docs: README files for all 7 npm packages
- ci: changesets-based release workflow for automated npm publishing

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.3...v0.9.4

## v0.9.3

- perf: replaced `googleapis` (194 MB) with `google-auth-library` (776 KB) — **250x smaller install**
- feat: standalone binaries — no Node.js required (macOS, Linux, Windows)
- feat: install script with SHA256 checksum verification
- feat: GitHub Actions workflow builds and attaches binaries to every release

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.2...v0.9.3

## v0.9.2

- feat: **interactive mode** — `gpc publish`, `gpc releases upload`, and `gpc config init` now prompt for missing options in a terminal
- feat: respects `--no-interactive`, `GPC_NO_INTERACTIVE`, and CI environment detection
- feat: **audit logging** — all write operations logged to `~/.config/gpc/audit.log` (JSONL)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.1...v0.9.2

## v0.9.1

- docs: expanded README with plugin system, vitals thresholds, purchases, pricing, and dry-run sections
- docs: complete CHANGELOG covering all versions from v0.1.0 through v0.9.0

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.9.0...v0.9.1

## v0.9.0

Full security audit across all packages.

- fix: **command injection** — replaced `exec()` with `execFile()` in `gpc docs`
- fix: **prototype pollution** — config parser now strips `__proto__`, `constructor`, `prototype` keys
- feat: **output redaction** — sensitive fields (`private_key`, `accessToken`, `password`, etc.) automatically redacted
- fix: **cache permissions** — token cache directory set to `0o700` (owner-only)
- feat: **path validation** — `safePath()` and `safePathWithin()` prevent directory traversal

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.7...v0.9.0

## v0.8.7

- feat: `gpc plugins init <name>` — scaffold a new plugin project with tests
- feat: `gpc plugins approve/revoke <name>` — control which third-party plugins can load
- feat: first-party plugins (`@gpc-cli/*`) auto-trusted, third-party require explicit approval

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.6...v0.8.7

## v0.8.6

- feat: plugins can now register custom CLI commands — they show up in `gpc --help`
- feat: `beforeRequest` / `afterResponse` hooks — observe or modify every HTTP call
- feat: `gpc plugins list` — shows loaded plugins with name, version, and trust status
- fix: hook failures never block API calls or crash the CLI

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.5...v0.8.6

## v0.8.5

- feat: image validation on upload — checks format (PNG/JPEG), dimensions, and size limits per type
- feat: `gpc vitals compare <metric>` — compare current vs previous period, with trend detection
- feat: track validation now supports wear, automotive, tv, and android_xr form factors

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.4...v0.8.5

## v0.8.4

- feat: `gpc publish <file>` — one command to validate, upload, set track, add notes, and commit
- feat: `gpc validate <file>` — pre-flight checks without uploading
- feat: `--notes-dir <dir>` — read multi-language release notes from a directory of `<lang>.txt` files

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.3...v0.8.4

## v0.8.3

- feat: token caching — avoids re-signing JWTs on every command
- feat: `GOOGLE_APPLICATION_CREDENTIALS` support — works with gcloud's default credentials
- feat: named auth profiles — store multiple service accounts and switch between them
- feat: `gpc auth login --profile <name>`, `gpc auth switch <name>`, `gpc auth profiles`

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.2...v0.8.3

## v0.8.2

- feat: file validation before upload — checks magic bytes, extension, and size limits
- feat: `--mapping <file>` on `gpc releases upload` — upload ProGuard/R8 deobfuscation files
- feat: `--retry-log <path>` — write retry attempts to a JSONL file for debugging

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.1...v0.8.2

## v0.8.1

- feat: pagination helpers for all list endpoints — no more manual page handling
- feat: rate limiting — automatic request throttling based on Google Play API quotas
- feat: `--limit` and `--next-page` flags on reviews, subscriptions, IAP, purchases, and users

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.8.0...v0.8.1

## v0.8.0

GPC now covers the **entire Google Play Developer API v3** — 162 endpoints, 50+ commands.

- feat: plugin system — extend GPC with custom commands and lifecycle hooks
- feat: `gpc plugins list` — see loaded plugins and their trust status
- feat: `@gpc-cli/plugin-ci` — built-in CI plugin (GitHub Actions, GitLab CI, Jenkins, CircleCI, Bitrise)

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.7.0...v0.8.0

## v0.7.0

- feat: `gpc reports list/download` — financial and stats reports
- feat: `gpc users list/get/invite/update/remove` — manage developer account users
- feat: `gpc testers list/add/remove` — manage testers on testing tracks
- feat: grant management — assign per-app permissions to users
- feat: bulk tester import from CSV

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.6.0...v0.7.0

## v0.6.0

- feat: `gpc subscriptions list/get/create/update/delete` — full subscription management
- feat: `gpc subscriptions base-plans` — activate, deactivate, delete, and migrate prices
- feat: `gpc subscriptions offers` — create and manage subscription offers
- feat: `gpc iap list/get/create/update/delete` — in-app product management
- feat: `gpc iap sync --dir products/` — bulk sync products from local files
- feat: `gpc purchases get <token>` — look up a purchase (v1 + v2 API)
- feat: `gpc purchases acknowledge/consume` and `gpc purchases subscription get/cancel/defer/revoke`
- feat: `gpc orders refund` and `gpc purchases voided list`
- feat: `gpc pricing convert` — convert prices across regions

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.5.0...v0.6.0

## v0.5.0

- feat: `gpc reviews list` — filter by star rating, language, or date
- feat: `gpc reviews get` and `gpc reviews reply` — read and respond to user reviews
- feat: `gpc vitals overview` — crash rate, ANR rate, and startup time at a glance
- feat: `gpc vitals crashes/anr/startup/rendering/battery/memory` — deep dive into each metric
- feat: `gpc vitals anomalies` — surface detected anomalies
- feat: dimension filtering — slice vitals by app version, OS level, or device
- feat: threshold-based exit codes for CI — fail your pipeline if crash rate exceeds a limit

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.4.0...v0.5.0

## v0.4.0

- feat: `gpc listings get` — fetch store listings for one or all languages
- feat: `gpc listings update` — update title, description, and other listing fields
- feat: `gpc listings pull/push` — sync store listings between local files and Play Console
- feat: `gpc listings push --dry-run` — preview what would change before pushing
- feat: `gpc listings images list/upload/delete` — manage screenshots, icons, and feature graphics
- feat: `gpc listings availability` — check country availability
- feat: Fastlane metadata directory format compatibility — drop-in replacement for `fastlane supply`

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.3.0...v0.4.0

## v0.3.0

- feat: `gpc releases upload <file>` — upload AAB or APK with a progress bar
- feat: `gpc releases status` — see the current release on every track
- feat: `gpc releases promote` — move a release from one track to another
- feat: `gpc releases rollout increase/halt/resume/complete` — control staged rollouts
- feat: `gpc releases notes set` — set release notes inline or from a file
- feat: `gpc tracks list` and `gpc tracks get` — inspect available tracks
- feat: `gpc status` — one-line overview of releases across all tracks

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.2.0...v0.3.0

## v0.2.0

- feat: typed API client for Google Play Developer API v3
- feat: automatic retry with exponential backoff on 429 and 5xx errors
- feat: edit lifecycle management — insert, modify, validate, commit (with auto-cleanup on failure)
- feat: `gpc apps list` — see all apps on your developer account
- feat: `gpc apps info <package>` — app details at a glance

**Full Changelog**: https://github.com/yasserstudio/gpc/compare/v0.1.0...v0.2.0

## v0.1.0

- feat: service account authentication with JSON key files
- feat: OAuth2 token generation for local development
- feat: config file discovery — searches for `.gpcrc.json` up the directory tree
- feat: environment variable overrides (`GPC_APP`, `GPC_PROFILE`, `GPC_OUTPUT`, etc.)
- feat: `gpc auth login/logout/status/whoami` commands
- feat: `gpc config init/show/set` commands
- feat: `gpc doctor` — validates connectivity and auth in one check
- feat: shell completions for bash, zsh, and fish
- feat: output formats — table, JSON, YAML, markdown

**Full Changelog**: https://github.com/yasserstudio/gpc/commits/v0.1.0
