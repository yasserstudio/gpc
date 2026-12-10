---
outline: deep
pageClass: wide-page
head:
  - - meta
    - name: robots
      content: noindex, follow
---

# Changelog

All notable user-facing changes to GPC are documented here. For full release details, see the [GitHub Releases](https://github.com/yasserstudio/gpc/releases) page.

## v1.3.0 <Badge type="tip" text="latest" />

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

## v1.2.0

A minor release: GPC now creates, checks and targets subscription retention offers, and reads what happens after a subscriber accepts one. **CI impact:** `gpc purchases subscription cancel`, `cancel-v2`, `defer`, `defer-v2`, `target-offer` and `untarget-offer` now need `--yes` in a non-interactive run, like refunds (see below).

- feat: retention offers. `gpc subscriptions offers create <product> <base-plan> --retention cohort|per-user --offer-id <id> --discount <fraction>` builds the offer from the base plan, copying its billing period and regions. Cohort offers take `--min-duration`, `--multiple-claims`, `--cooldown`, `--start` and `--end`. The offer is created as a draft; `--activate` also activates it. `offers update` accepts the same targeting flags. New [Retention Offers guide](../guide/retention-offers).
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

- fix: subcommand flags that share a name with a global flag were silently ignored — the global flag consumed them. `gpc auth login --profile` now creates the profile (it never did, on any platform), `gpc init --app` uses the package name you passed, `gpc install-skills --yes` skips prompts, and `gpc migrate fastlane --dry-run` no longer writes files during a preview.
- fix: flags that never worked because of the same conflict were renamed: `reviews export --output-file`, `migrate fastlane --out-dir`, `status --desktop-notify`, and `generated-apks download` / `system-apks download` `--output-file`. The two download commands previously failed on every invocation because their own required flag could never be satisfied.
- fix: re-running `auth login --profile <name>` updates that profile's credentials in place instead of erasing its other settings (`app`, `developerId`, `reports`), so key rotation is safe.
- fix: `auth logout --profile <name>` clears only that profile's credentials instead of deleting the whole profile, and the CLI can no longer be left pointing at a profile that does not exist.
- fix: `doctor --fix` refuses to overwrite an existing config file that failed to load, instead of resetting it to empty.
- fix: `auth login --adc --profile` returns a usage error instead of silently ignoring the profile; the interactive login wizard now offers a global `-p <name>` as its default profile.
- feat: `status --watch` delivers `--desktop-notify` desktop notifications on every poll cycle, not just single runs.
- docs: repaired the documentation site build and the homepage coverage links, which returned 404.

**Tests:** 2,630 (+18).

---

## v0.9.94

Upload errors now name the real problem, and plugins are trusted on evidence rather than on their name.

- fix: upload failures caused by an incomplete Play Console "App content" declaration are no longer reported as service account permission errors. They return `API_DECLARATION_REQUIRED`, quote Google's own explanation verbatim, and point at Policy -> App content. Google's 403 for these cases often contains the word "permissions", which is what previously misrouted the diagnosis.
- fix: requests rejected for insufficient OAuth scopes are no longer reported as missing Play Console permissions. The two arrive as the same error but are fixed in different places.
- feat: `gpc preflight` flags apps that request foreground service permissions with an informational `policy-app-content-declaration` finding, so the declaration can be completed before an upload rather than after it is rejected. The declaration lives in Play Console and cannot be read from the AAB, so this advises rather than fails.
- security: plugins are no longer trusted because of their package name. Trust is read from the installed package itself, so a package that merely resolves under the first-party namespace no longer inherits unrestricted access.
- feat: plugin request, response, and command-error hooks now run. They existed but were never connected, so a plugin that registered them received nothing. Credentials are redacted from everything a plugin can observe, and plugin authors can mark their own command options as sensitive.
- breaking: third-party plugins must declare which hooks they use before they can load. Existing approvals keep working with a warning; approvals stored as relative paths need approving again, because the old format did not record which project they belonged to.

**Tests:** 2,612 (+72).

---

## v0.9.93

Report downloads are now real: stats and financial CSVs straight from Google Play's report bucket.

- feat: `gpc reports list`, `gpc reports download stats`, and `gpc reports download financial` now fetch Play bulk reports directly from your account's Cloud Storage bucket. They previously only explained where to find the files; now they list, download, decompress, and decode them to clean UTF-8 CSV, ready to pipe into any tool.
- feat: `--dimension` on stats downloads (overview, country, device, app_version, and more), `--bucket` to override the derived `pubsite_prod_<developerId>` bucket, plus `reports.bucket` config and `GPC_REPORTS_BUCKET` environment variable.
- feat: financial ZIP archives are unwrapped automatically when they hold a single CSV; save the whole archive with `--output-file report.zip` or get every entry inline with `--json`.
- feat: `gpc doctor` now probes report-bucket access and tells you when the service account is missing the Play Console "download bulk reports" grant. New `gpc auth clear-cache` clears cached tokens without touching credentials.
- security: the read-only storage scope is requested only by the reports commands, never by anything else, and cached tokens are keyed by scope so they cannot cross over.

One-time setup: enable "View app information and download bulk reports (read-only)" for your service account under Play Console -> Users and permissions, and set your `developerId` (or `reports.bucket`) so GPC can find the bucket.

**Tests:** 2,540 (+37).

---

## v0.9.92

Screenshot ordering fix for store-listing image sync.

- fix: `gpc listings images sync --delete` now preserves screenshot display order. Google Play has no reorder endpoint, so a partial update that reconciled by content alone left screenshots out of order; the command now replaces a language and image type in filename order when the order or content differs, and skips a set that is already correct.
- fix: `--delete` no longer removes image types you do not keep locally. A missing local folder for a type (for example your app icon) is left untouched, while a present-but-empty folder still clears that type on purpose.
- perf: a language and image type is cleared in a single API call instead of one delete per image, which helps stay within the daily save quota on large multi-language syncs.

**Tests:** 2,503 (+5).

---

## v0.9.91

Google Play July 15, 2026 policy update, dependency health, and a docs refresh.

- feat: `gpc preflight` and `gpc verify checklist` track Google's July 15, 2026 policy update. The `READ_CALL_LOG` finding notes that account verification via phone call is no longer an accepted use case and points to the Digital Credentials API (or SMS Retriever API). A new advisory and checklist step cover the mandate that every app on your account be registered in Play Console, since unregistered apps risk removal.
- chore: safe dependency updates (google-auth-library, protobufjs, yauzl, and dev tooling).
- docs: outcome-led homepage, answer-first intros on the Games and Android CLI pages, and benefit-led page metadata.

**Tests:** 2,498 (+3).

---

## v0.9.90

Release readiness, review insight, and Play Games sync.

- feat: `gpc doctor --score` grades how ready your app is to publish on an A to F scale, with a weighted breakdown and fix suggestions. `gpc doctor --badge` prints a shareable readiness badge for your README.
- feat: `gpc reviews list --sort newest|oldest|rating` sorts reviews, and `gpc status --full` adds a local topic, sentiment, and keyword breakdown of recent reviews (no review text leaves your machine).
- feat: `gpc games achievements|leaderboards set-icon` uploads icons, and `push`/`pull` bulk-sync configurations to and from a directory of JSON files.
- feat: `gpc preflight` and `gpc verify checklist` surface Google's September 30, 2026 developer-verification enforcement and its first markets.
- ci: the Socket Security scan no longer reports a spurious failure on Dependabot pull requests.

**Tests:** 2,495 (+74).

---

## v0.9.89

Preflight scanner reliability fix for the standalone (Homebrew) binary.

- fix: `gpc preflight` (and `preflight manifest` / `preflight permissions`) no longer crashes and then hangs when scanning an AAB or APK on the standalone binary installed via Homebrew. The offline scanner now reads archives the same way on the standalone binary and the npm (Node) install, and can never hang on a corrupt or truncated file.

**Tests:** 2,421 (+3).

---

## v0.9.88

Preflight compliance refresh for Google Play's October 28, 2026 sensitive-permission deadlines (apps targeting Android 17 / API 37+).

- preflight: contacts check (`contacts-permission-broad`) now cites the October 28, 2026 enforcement date and the Android Contact Picker (`Intent.ACTION_PICK_CONTACTS`) alternative, and notes when your app already targets API 37+.
- preflight: new `location-minimal-scope` rule flags `ACCESS_FINE_LOCATION` and recommends the Android location button as the minimum scope for one-time precise location (info; warning at API 37+).
- preflight: geofencing check (`geofencing-foreground-service`) updated to the October 28, 2026 API 37+ enforcement window; points to the Geofencing API for migration.
- fix: `gpc init` scaffolds `.preflightrc.json` with `targetSdkMinimum: 36` (the current Play floor) instead of 35.

**Tests:** 2,418 (+5).

---

## v0.9.87

Consistent list output and compliance docs.

- **breaking:** `gpc grants list`, `gpc testers list`, and `gpc tracks list` now return the same `--json` envelope as every other list command: `{ <key>, nextPageToken, meta.count, message? }`. Scripts that read these as a bare array (or, for `testers`, a raw object) must read the named key instead. Table output is unchanged.
- docs: new FAQ entry on Google's third-party US app-store listing syndication and the July 22, 2026 opt-out.
- docs: subscriptions page notes the Play Billing Library v8 requirement (August 31, 2026 deadline).
- docs: preflight page refreshes the Android 17 (API 37) large-screen resizability note.

**Tests:** 2,413 (+5).

---

## v0.9.86

Complete Google Play Games API. Resolves [#80](https://github.com/yasserstudio/gpc/issues/80).

- feat: full CRUD for achievement and leaderboard configurations via the Games Configuration API (`gamesconfiguration v1configuration`). 10 new endpoints: `list`, `get`, `create`, `update`, `delete` for both resource types.
- feat: `gpc games achievements diff` and `gpc games leaderboards diff` compare local JSON against remote configuration for sync workflows.
- feat: `--game-id` flag, `GPC_GAME_ID` env var, and `games.applicationId` in `.gpcrc.json` for the numeric application ID.
- **breaking:** `gpc games events` removed. Events are configured through the Play Console UI. The previous command was read-only against the player-facing runtime API.
- **breaking:** existing runtime list commands moved under `gpc games runtime`.

**Endpoint count:** 217 to 227. **Tests:** 2,408 (+28).

---

## v0.9.85

Completes the v0.9.84 install fix.

- fix: `npm install -g @gpc-cli/cli` now installs cleanly. v0.9.84 resolved the workspace references in `@gpc-cli/cli` and `@gpc-cli/core`, but `@gpc-cli/api` had not changed version and so was not republished — its existing package still referenced an internal package that a fresh install could not resolve. This release republishes it (and the packages that depend on it) with concrete versions.

**Tests:** 2,380 (unchanged).

---

## v0.9.84

Install fix and regional pricing control.

- fix: `npm install -g @gpc-cli/cli` no longer fails with `EUNSUPPORTEDPROTOCOL`. Published packages from v0.9.77 to v0.9.83 carried internal `workspace:` dependency references that a fresh install could not resolve; publishing now writes concrete versions. If you hit this, upgrade with `npm install -g @gpc-cli/cli@latest`.
- fix: `--regions-version` is now applied. On `subscriptions` and `one-time-products` create, update, and offer create/update, the flag is sent to Google Play to select the regional pricing version (for example, opt in to a newer region/currency list). It was previously accepted but ignored, so updates always used the default `2022/02`. Thanks to @softlion for the report and fix.

**Tests:** 2,380 (+8).

---

## v0.9.83

Response and usage quality: paginated lists resume correctly, and `list` output is more consistent and faithful than the raw Google Play API.

- fix: `list` commands can now page past the first batch. `paginateAll` was always returning an empty continuation token, so `--limit` with `--next-page` could not advance (reviews, users, purchases, iap, subscriptions). The voided-purchases default path also no longer drops its token.
- feat: `list --json` now returns a consistent envelope -- the items under their named key (`reviews`, `users`, `subscriptions`, ...), a `nextPageToken` (`null` when there are no more pages), a `meta.count`, and a `message` when empty. Human output gains a "more results" footer. **Breaking:** `reviews` and `iap` `list --json` previously returned a bare array; scripts using `jq '.[]'` should switch to `jq '.reviews[]'` (or the matching key).
- fix: Google's `"package not found"` 404 now maps to `API_APP_NOT_FOUND` (previously fell through to the generic code), and unmapped HTTP statuses now carry a message and a suggestion.
- feat: money is formatted using each currency's ISO 4217 minor unit (JPY shows 0 decimals, KWD/BHD 3) instead of always assuming 2.
- feat: `reviews list` adds `hasReply` and `lang` columns, an explicit `[truncated]` marker, and a `--full-text` flag for untruncated text.
- fix: CSV and TSV exports neutralize spreadsheet formula injection (cells starting with `= + - @`).

**Tests:** 2,372 (+27 net).

---

## v0.9.82

Dependency health, docs alignment, and lint cleanup.

- chore: bump AI SDK to v6/v3 (`ai` 5 -> 6, `@ai-sdk/anthropic` 2 -> 3, `@ai-sdk/openai` 2 -> 3, `@ai-sdk/google` 2 -> 3). Zero code changes needed; all v6 breaking changes are N/A for GPC's usage.
- fix: bump `google-auth-library` 10.6.2 -> 10.7.0 (clears the only tracked production audit finding -- `brace-expansion` transitive via `gaxios > rimraf > glob`)
- chore: bump `turbo` 2.9.6 -> 2.9.16 (fixes CSRF + Yarn Berry code execution, dev-only)
- chore: bump `eslint` 10.2.0 -> 10.4.1, `vitest` 4.1.4 -> 4.1.8, `typescript-eslint` 8.58.1 -> 8.60.1, `prettier` 3.8.2 -> 3.8.3, `protobufjs` 8.2.1 -> 8.6.0, `yauzl` 3.3.0 -> 3.3.2
- fix: 30 lint warnings eliminated in `packages/cli/src/` -- replaced `as any` casts with proper types from `@gpc-cli/api` (18 `no-explicit-any`) and removed unnecessary `!` assertions (12 `no-non-null-assertion`)

**Tests:** 2,345 (unchanged). **Endpoint count:** unchanged at 217.

---

## v0.9.81

The GPC GitHub Action, plus a credential-precedence fix.

- feat: launched the [GPC GitHub Action](https://github.com/marketplace/actions/gpc-publish-to-google-play) on the Marketplace. Publish to Google Play from GitHub Actions in one step, with a built-in preflight compliance gate. Drop-in migration from `r0adkll/upload-google-play`: the same inputs work, so switching is a one-line `uses:` change.
- fix: `GPC_SERVICE_ACCOUNT` / `GPC_APP` environment variables and the `--service-account` / `--app` flags now correctly override an active config profile. Previously the profile took precedence, which could target the wrong app or account on a machine that already had a profile configured.

**Tests:** 2,345 (+2 net).

## v0.9.80

Full-codebase security audit, Google API alignment, and code quality pass.

**Security (15 fixes):**

- fix: project `.gpcrc.json` can no longer self-approve plugins (bypass the user trust gate)
- fix: shell injection in staged-publish npm version check
- fix: CI hardening -- release tag validation, pinned npm/cdxgen versions, deepsec restricted to push events
- fix: webhook payloads are now redacted before dispatch to Slack/Discord/custom endpoints
- fix: auth error messages no longer leak credential content on long inputs
- fix: ADC token cache uses hash-based keys to prevent multi-account confusion
- fix: preflight `testOnly` attribute now read from `<application>` element (was incorrectly reading from `<manifest>` root)
- fix: preflight 16KB alignment scanner now checks APK native libraries (was AAB-only)
- fix: preflight ELF header read increased from 256 to 4096 bytes (catches late PT_LOAD entries)
- fix: preflight result now reports `skippedScanners` when scanners are filtered out
- fix: `gpc watch` breach handler fires on every breach cycle (halt is still gated to prevent repeated halts)
- fix: `gpc status` now surfaces section API errors instead of silently reporting healthy
- fix: generated CI templates now include `--ignore-scripts` for supply chain safety
- fix: plugin `register()` crash no longer takes down the CLI
- feat: plugin permissions are now enforced at hook registration time (not just validated)

**API alignment (13 fixes, discovery doc rev 20260520):**

- fix: `canceledStateContext` -- nest `cancelTime` inside `userInitiatedCancellation` to match Google's schema
- fix: `outOfAppPurchaseContext` -- replace incorrect `externalTransactionToken` with `expiredPurchaseToken`
- fix: `signupPromotion` -- replace flat `{promotionType, promotionCode}` with nested `{oneTimeCode, vanityCode}`
- fix: `User.developerAccountPermission` renamed to plural `developerAccountPermissions`, added `accessState` and `partial`
- fix: `inappproducts.batchGet` query parameter key corrected from `packageName.sku` to `sku`
- feat: `latencyTolerance` param added to `inappproducts.update` and `delete`
- feat: deprecation warning on `acknowledgeSubscription` v1 (GPC_DEP004)
- feat: pagination support on `oneTimeProducts.listOffers` (`pageSize`/`pageToken`)
- feat: `Grant.name`, `buyOption.legacyCompatible`/`multiQuantityEnabled`, `rentOption.expirationPeriod`, `replacementMode`, tax compliance fields

**Code quality (20 fixes):**

- fix: `bundles.list` and `tracks.list` null-safety (prevented crash on empty apps)
- feat: `download()` now retries with exponential backoff (matches `request()` pattern)
- fix: 10 sites of `|| []` standardized to `?? []` for correct null-coalescing
- fix: batch methods now use `URLSearchParams` instead of manual string concatenation
- fix: consistent error types -- `GpcError` replaces raw `Error` and `process.exit()` across CLI and core
- fix: config JSON parse errors now throw `ConfigError` with actionable suggestions
- fix: profile name validation rejects prototype pollution keys
- feat: watch metrics queries now run in parallel (~500ms saved per polling round)
- refactor: shared `formatSize()` utility (deduplicated from 2 files)
- refactor: `os.homedir()` replaces `process.env.HOME` in CLI commands

**Tests:** 2,343 (+11 net).

**Endpoint count:** unchanged at 217.

---

## v0.9.79

Upload and rollout visibility, edit session clarity, and API type improvements.

- feat: auto-rescue visibility -- upload, promote, assign, and rollout commands now return `reviewPending: true` and a `nextStep` hint when Google rejects the commit due to a pending rejected update; a console banner explains what happened and directs you to Play Console > Publishing overview > Send for review
- feat: bundle processing progress -- elapsed time and attempt count are logged to stderr during the server-side bundle processing wait
- fix: `API_EDIT_EXPIRED` error message now reads "Your edit session expired (they last ~1 hour). No data was lost. Retrying is safe."
- feat: internal track uploads set `reviewSkipped: true` in output and log "no Google review required"
- feat: new `API_ROLLOUT_DECREASE_FORBIDDEN` error code with "halt first" suggestion when attempting to decrease a staged rollout percentage
- feat: dry-run upload output now includes `executed` and `skipped` arrays for clarity
- feat(api): new `OfferPhaseDetails` type replacing deprecated `OfferPhase` (sunset Aug 31 2028)
- feat(api): `purchases subscription get` now returns `onHoldPendingOrderId` and `gracePeriodPendingOrderId` as top-level convenience fields alongside the existing state context objects
- fix(preflight): `targetSdkMinimum` default bumped from 35 to 36 (Android 16, required Aug 31 2026)
- ci: Node 24 added to test matrix (Node 22 + 24)

**Tests:** 2,332 (unchanged).

**Endpoint count:** unchanged at 217.

---

## v0.9.78

Track safety, review flag coverage, and a new assign command.

- fix: `gpc tracks update` no longer silently wipes track contents when version codes are passed as strings or nested JSON -- versionCode coercion now handles all input shapes correctly
- fix: `--changes-not-sent-for-review` flag now works on all 15+ commands that modify releases (previously only worked on upload)
- feat: `gpc releases assign` assigns an already-uploaded version code to a track without re-uploading the artifact

**Tests:** 2,332 (+13 net).

**Endpoint count:** unchanged at 217.

---

## v0.9.77

Fix large AAB upload timeout; supply chain hardening.

- fix: large AAB uploads (65MB+) no longer fail with `BUNDLE_PROCESSING_TIMEOUT` -- extended server-side processing poll from ~31s to ~86s (Fibonacci backoff) and added multi-retry guard on validate/commit (15s, 30s, 45s delays)
- feat: npm publish pipeline now uses Trusted Publisher (OIDC authentication, no long-lived tokens) and Staged Publishing (human 2FA approval before packages go live)

**Tests:** 2,319 (+6 net).

**Endpoint count:** unchanged at 217.

---

## v0.9.76

Google I/O 2026 response: API parity, docs alignment, blog launch.

- feat(api): add `onHoldStateContext` and `inGracePeriodStateContext` to `SubscriptionPurchaseV2` with `renewalDeclined.pendingOrderId` structure (May 2026 Play Developer API)
- fix(api): remove premature DEP004 warning on `acknowledgeSubscription` (not deprecated per Google)
- fix(api): correct cancel/defer deprecation shutdown date (Aug 2028, not 2027)
- docs: May 2026 deprecation wave (cancel, defer, `offer_phase` field -- shutdown Aug 2028)
- docs: alternatives page updated for Android CLI 1.0 stable and AI Studio
- docs: Android 17 (API 37) awareness notes on preflight pages
- docs: subscription recovery tip (30 to 60 day window)
- feat(docs): blog section with BlogPosting JSON-LD and article OG tags
- fix(docs): harden all 11 JSON-LD blocks with `safeJsonLd` helper
- fix(docs): URL origin guard, defensive frontmatter parsing
- fix(api): align `SubscriptionPurchaseV2` fields with Google API reference (add `etag`, `latestOrderId`, nested state contexts, line item sub-fields)
- fix(api): align v2 defer with real contract (`deferralContext` with etag + deferDuration, not v1 expiry pattern)
- fix(api): align v2 cancel with real contract (`cancellationContext` wrapper with `CancellationType` enum)
- fix(api): align v2 revoke with real contract (`revocationContext` required, supports full/prorated/item-based refund)
- feat(cli): `gpc purchases subscription revoke` now supports `--refund-type` (full, prorated, item) and `--product-id`
- fix(api): full API contract audit -- 50+ type/client fixes against Google's official reference docs:
  - Critical: `orders.batchGet` (GET not POST), `orders.refund` (empty body, revoke query param), `generatedapks.download` (correct URL), `InAppProduct.defaultPrice` (Price type), `apprecovery.addTargeting` (targetingUpdate wrapper)
  - High: Subscription/OneTimeProduct listings (array not Record), Order/OrderLineItem rewrite, BasePlan fields, DeviceTierConfig shape, ExternalTransaction fields, UserComment.deviceMetadata
  - Medium: ProductPurchase/SubscriptionPurchase v1 missing fields, pagination support, latencyTolerance on activate/deactivate, externaltransactions.create query param
- fix(cli): `gpc purchases orders refund` now uses `--revoke` flag (removed non-existent `--full-refund`/`--prorated-refund`)
- fix(cli): `gpc external-transactions create` now requires `--transaction-id`
- docs: landing page streamlined (10 sections to 6, coverage grid 12 to 9 cards)
- docs: navigation reduced from 8 to 5 top-level items
- docs: added sidebar navigation for glossary, alternatives, users, and migration pages

**Tests:** 2,313 (+3 net).

**Endpoint count:** unchanged at 217.

---

## v0.9.75

Data safety API fix and input validation.

- fix(api): `gpc data-safety update` now sends the correct CSV format (`safetyLabels` field) instead of structured JSON that the API silently rejected
- fix(core): reject missing, empty, or oversized (>1 MB) data safety CSV files with clear error messages
- docs: data-safety command page rewritten to reflect real API contract and limitations

**Tests:** 2,310 (+1 net).

**Endpoint count:** unchanged at 217.

---

## v0.9.74

Security hardening release based on a deepsec audit (16 findings resolved).

**Security fixes:**

- fix(core): approve plugins before `import()` executes module code (plugin RCE)
- fix(api): validate resumable upload session URI origin against upload host (SSRF)
- fix(core): use `lstat()` to reject symlinks in `--notes-dir` (path traversal)
- fix(cli): stop echoing sensitive values in `gpc config set` output
- fix(cli): strip proxy credentials from `gpc doctor` diagnostic output
- fix(cli): allowlist env vars for child process in `gpc install-skills`
- fix(cli): check vitals thresholds before rollout increase in `gpc releases`
- fix(cli): respect `--dry-run` for image upload and delete in `gpc listings`
- fix(api): apply `encodeURIComponent` to all API path parameter interpolations
- fix(cli): redact purchase tokens in RTDN notification output
- fix(api): sanitize sensitive path segments in HTTP error messages
- fix(cli): filter sensitive flags from argv in webhook notify payload
- fix(core): sanitize formula injection characters in review CSV export
- fix(core): harden AI changelog prompt against injection via commit messages
- fix(api): add per-bucket mutex to rate limiter to fix concurrent waiter race
- fix(core): scope CI template secrets to upload step only

**CI hardening:**

- feat(ci): deepsec scan added to CI pipeline (runs on every PR)
- feat(ci): `pnpm.onlyBuiltDependencies` enforces install-script allowlist

**Tests:** unchanged at 2,281.

**Endpoint count:** unchanged at 217.

---

## v0.9.73

Skills check, Android CLI detection, upload with inline AI changelog.

**New:**

- feat: `gpc skills check` scans installed agent skills across `.agents/skills/`, `~/.claude/skills/`, `~/.cursor/skills/`, and `~/.gemini/skills/`. Reports local version, latest pack version (via GitHub API), and path. Supports `--json`, `--dir`, `--repo`.
- feat: `gpc doctor` now detects Google's Android CLI installation (check #24). Reports version if found, suggests install URL if not.
- feat: `--changelog-ai` flag on `gpc releases upload`. Generates AI-translated release notes inline during upload. Combine with `--locales <csv|auto>`, `--provider`, and `--model`. Reuses the existing `@gpc-cli/core` translation pipeline.

**Docs:**

- Guide sidebar split into 4 groups (Getting Started, Publishing, Advanced, Resources).
- Commands "System" group split into 3 (Setup & Config, Tools, Extensibility).
- New pages: Recipes (17 copy-pasteable commands), Staged Rollout Strategy, Rate Limits reference.
- FAQPage schema added on troubleshooting page. 4 new FAQ entries (AAB upload, staged rollouts, translation, Managed Google Play).
- Homepage coverage grid cards now link to command pages.
- Glossary cross-links on quick-start, authentication, enterprise publishing, preflight pages.
- All 7 package.json files updated with `homepage` and expanded `keywords`.
- WebSite JSON-LD, `og:site_name`, `og:locale`, `twitter:site`, `twitter:creator` meta tags added.
- Nav dropdown renamed "Release Notes" to "Changelogs".
- Stale counts fixed across 10+ files (tests, skills).

**Tests:** 2,269 to 2,281 (+12).

**Endpoint count:** unchanged at 217.

---

## v0.9.72

API compliance patch.

- fix(api): Correct `errorReports:search` endpoint path and add input validation.
- fix(api): Add warn-once deprecation notices to v1 subscription methods.
- fix(core): Add missing RTDN subscription notification types.
- docs(api): Update API coverage map with 2025-2026 changes.
- docs(homepage): Redesign below-features sections and align docs with v0.9.71.

---

## v0.9.71

Smarter `gpc doctor` with quota and plugin health checks.

**New:**

- feat: `gpc doctor` now checks API quota proximity. Warns if daily usage exceeds 80% of the 200,000 call limit or per-minute usage exceeds 80% of the 3,000 call limit. Reads from the local audit log.
- feat: `gpc doctor` now validates plugin health. Discovers and attempts to load all configured plugins, reporting each by name and version. Failed plugins are flagged with a reinstall suggestion.

**Tests:** 2,260 to 2,269 (+9).

**Endpoint count:** unchanged at 217.

---

## v0.9.70

Release polish, Fastlane-style changelog fallback, and Node.js 22 CI.

**New:**

- feat: `--in-app-update-priority <0-5>` flag on `gpc releases upload` sets Android in-app update priority (0 = default, 5 = highest).
- feat: `--retain-version-codes <csv>` flag on `gpc releases upload` keeps previous version codes alongside the new upload in the same track release.
- feat: `default.txt` changelog fallback for `--notes-dir`. Directories with locale subdirectories are auto-detected as Fastlane-style versioned notes: reads `{lang}/{versionCode}.txt` first, falls back to `{lang}/default.txt` per language.

**Fixes:**

- fix: `promoteRelease` now preserves `inAppUpdatePriority` and `name` from the source release (previously dropped on promote).
- fix: vitals commands no longer fail with `400 INVALID_ARGUMENT` when Google's reporting freshness lags behind yesterday's date. GPC now queries the metric set freshness endpoint and clamps the date range automatically. Affects `gpc vitals crashes`, `gpc vitals anr`, `gpc status`, `gpc watch`, and all other vitals queries.

**Infrastructure:**

- ci: all GitHub Actions workflows upgraded from Node.js 20 to Node.js 22 LTS.
- api: new `getMetricSetFreshness()` method on the reporting client for querying Google's data freshness boundary per metric set.

**Tests:** 2,237 to 2,260 (+23).

**Endpoint count:** unchanged at 217.

---

## v0.9.69

SHA-256 image sync, standalone bundle commands, and automatic rescue for rejected-update 403s.

**New:**

- feat: `gpc listings images sync` with SHA-256 content-hash dedup — only uploads images that have actually changed. `--delete` removes remote images with no local match. `--dry-run` previews the diff without touching Play.
- feat: `gpc bundles list` lists all bundles for the app. `gpc bundles find <version-code>` fetches a specific bundle. `gpc bundles wait <version-code>` polls until the bundle finishes processing (Fibonacci backoff).
- feat: `changesNotSentForReview` auto-rescue — when a commit 403s with the `changesNotSentForReview` error, GPC now detects it and automatically retries with `changesNotSentForReview: true`, recovering the edit without user intervention.
- fix: bundles command auth resolution now uses the shared `getClient` helper, consistent with all other commands.

**Tests:** 2,196 to 2,237 (+41).

**Endpoint count:** unchanged at 217.

---

## v0.9.64

Write translated Play Store release notes into a draft release. `gpc changelog generate --target play-store --locales auto --ai --apply` completes the changelog-generation series (v0.9.61-v0.9.64): from git commit to translated "What's new" text, written into your draft release, in one command.

Also fixes a race condition where large AAB uploads could fail validation because Google's server-side processing hadn't finished, and adds an embedded documentation system so all 99 docs pages are available offline in the terminal.

**New:**

- feat(cli): `--apply` flag on `gpc changelog generate --target play-store` writes generated release notes into the draft release on `--track` (default: production). Locales with `placeholder` or `failed` status are blocked. Retries on 409 Conflict with a fresh edit.
- feat(cli): `--track <name>` flag selects which Play Store track to write to when using `--apply`.
- feat(cli): `gpc docs list` lists all embedded documentation topics grouped by section.
- feat(cli): `gpc docs show <topic>` renders a documentation page in the terminal with ANSI formatting. Fuzzy slug matching: `gpc docs show auth` finds `guide/authentication`.
- feat(cli): `gpc docs search <query>` full-text search across all embedded documentation with ranked results and context snippets.
- feat(cli): `gpc docs init` generates a `GPC.md` quick-reference for AI agents. Auto-links `CLAUDE.md` and `AGENTS.md` if present.
- feat(cli): `gpc docs web [topic]` opens documentation in the browser (preserves pre-v0.9.64 behavior).
- feat(core): `applyReleaseNotes()` opens an edit, finds the draft release on the target track, merges release notes, validates, and commits. Uses `withRetryOnConflict` for 409 handling.
- feat(core): `validateBundleForApply()` and `bundleToReleaseNotes()` helpers for converting locale bundles to the Play Store API shape.
- feat(core): `waitForBundleProcessing()` polls `bundles.list` after AAB upload with Fibonacci backoff (2s, 3s, 5s, 8s, 13s). Fixes validation failures on large AABs where Google's server-side processing hadn't completed.
- perf(cli): documentation bundle (~120KB) is built at compile time and embedded in the binary. No runtime file reads, no network calls. Sub-millisecond search via a precomputed inverted index.

**Docs:**

- [Multilingual Release Notes](/guide/multilingual-release-notes) updated with `--apply` as the final workflow step.
- [`gpc changelog` reference](/commands/changelog) updated with `--apply` and `--track` flags, exit code 4, and usage examples.
- New page: [`gpc docs` reference](/commands/docs) documenting all five subcommands.

**Tests:** 2,037 to 2,076 (+39).

**Endpoint count:** unchanged at 217.

---

## v0.9.63

AI-assisted Play Store translation. `gpc changelog generate --target play-store --locales auto --ai` turns the v0.9.62 `[needs translation]` placeholder into real translated text via your own LLM key. Auto-detects whichever provider key is set (`AI_GATEWAY_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`) and picks sensible non-reasoning model defaults (`claude-sonnet-4-6`, `gpt-4o-mini`, `gemini-2.5-flash`). If `AI_GATEWAY_API_KEY` is set, requests route via the Vercel AI Gateway for 20+ providers and aggregate cost in USD reported per run.

**New:**

- feat(cli): `--ai` flag on `gpc changelog generate --target play-store` translates non-source locales via your own LLM key. Opt-in, off by default.
- feat(cli): `--provider <anthropic|openai|google>` and `--model <id>` override the auto-detected provider and per-provider defaults.
- feat(cli): global `--dry-run` with `--ai` prints the prompt that would be sent, without calling the LLM or spending tokens.
- feat(cli): `--strict` extended to translation failures — exits 1 if any locale fails (`rate_limited`, `auth`, `safety_blocked`, `timeout`, `network`, `no_source`).
- feat(cli): JSON output adds a top-level `ai` block with `path`, `provider`, `model`, `tokensIn`, `tokensOut`, plus `runId` and `costUsd` on the Gateway path.
- feat(core): Gateway-primary routing via `gateway("anthropic/claude-sonnet-4-6")` when `AI_GATEWAY_API_KEY` is present, falling back to direct `@ai-sdk/anthropic` / `@ai-sdk/openai` / `@ai-sdk/google` SDKs otherwise.
- feat(core): new `@gpc-cli/core` exports — `translateBundle`, `createTranslator`, `resolveAiConfig`, `fetchAggregateCost`, `classifyError`, `formatPathLabel`.
- perf(core): all four new AI SDK deps are lazy-loaded. `gpc changelog generate` without `--ai` imports none of them — cold-start budget preserved. A static-analysis test guards the built bundle against accidental top-level imports.
- feat(core): Gemini 2.5 models automatically have `thinkingConfig.thinkingBudget: 0` applied so users don't pay for reasoning tokens on a translation task.

**Docs:**

- [Multilingual Release Notes](/guide/multilingual-release-notes) — updated with `--ai` as the primary translation workflow; `--format prompt` retained as the offline / no-key alternative.
- [`gpc changelog` reference](/commands/changelog) updated with the new flags and exit codes.

**Tests:** 1,999 → 2,037 (+38).

**Endpoint count:** unchanged at 217.

**Runtime deps:** four added (all lazy-loaded) — `ai`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, `@ai-sdk/google`.

---

## v0.9.62

Multilingual Play Store release notes. `gpc changelog generate` now emits per-locale "What's new" text via `--target play-store --locales <csv|auto>`. The 500-character Play Store budget is checked per locale, non-source locales get a `[needs translation]` placeholder, and a new `--format prompt` emits a translation-ready LLM prompt — the bridge to opt-in AI translation in v0.9.63 (Vercel AI SDK) and `--apply` to draft releases in v0.9.64.

**New:**

- feat(cli): `gpc changelog generate --target play-store --locales <csv|auto>` emits per-locale Play Store "What's new" text. Three formats (`md`, `json`, `prompt`) mirror the github target.
- feat(cli): `--locales auto` reads your live Play Store listing via `client.listings.list` and returns every locale with an existing listing. Explicit CSV (`--locales en-US,fr-FR,de-DE`) stays offline.
- feat(core): `PlayStoreRenderer` plugged into the existing `Renderer` interface. New exports: `resolveLocales`, `renderPlayStore`, `buildLocaleBundle`, `PLAY_STORE_LIMIT` (500), `LocaleBundle`, `LocaleEntry` types.
- feat(cli): en-US source text is lossless (same bullets as the github target) truncated to 500 Unicode code points (`[...text].length`) with a stderr warning when over.
- feat(cli): `--strict` extended in play-store mode — exits 1 if any locale overflows 500 chars. Overflows are collected into a full report, not fail-fast.

**Docs:**

- New guide page: [Multilingual Release Notes](/guide/multilingual-release-notes) — full walkthrough, including the `--format prompt` workflow to bridge to v0.9.63.
- [`gpc changelog` reference](/commands/changelog) updated with `--target` and `--locales` flags.

**Tests:** 1,978 → 1,999 (+21).

**Endpoint count:** unchanged at 217.

---

## v0.9.61

Smarter changelog generation. `gpc changelog generate` reads your local git log, clusters related commits, lints subjects against project voice, and emits one of three outputs: canonical GitHub Release markdown, structured JSON, or a paste-ready prompt for Claude or ChatGPT. Pipe straight into `gh release create -F -` to ship a release end-to-end. The existing `gpc changelog` (read-only viewer) is unchanged — `generate` is a new subcommand.

This is the first release in a series ending with one-command commit→translated Play Store release notes (v0.9.62 adds `--target play-store`, v0.9.63 adds opt-in AI translation via the Vercel AI SDK).

**New:**

- feat(cli): `gpc changelog generate` produces release notes from local git commits. Three output modes: `--format md` (canonical GitHub Release markdown, default), `--format json` (structured for tooling), `--format prompt` (paste-ready LLM prompt).
- feat(core): commit-clustering algorithm groups related commits via file-path overlap, Jaccard keyword similarity, and time proximity. Headline scoring picks the largest-weight cluster as the suggested release theme.
- feat(core): revert-pair detection drops both sides; fixup commits (`wip`, `fix typo`, `address review`) are filtered. Verb canonicalization (`Added` → `add`). Conventional-commit scopes dropped per project convention.
- feat(cli): `--strict` flag escalates linter warnings to a non-zero exit code. Useful in CI to enforce project voice consistency.
- feat(cli): `--repo owner/name` overrides the auto-detected repo for the Full Changelog link. Both HTTPS and SSH git remotes are recognized.
- feat(cli): jargon linter scans emitted subjects for words ruled out of public release notes (`mutex`, `token bucket`, `homedir`, etc.). Hits emit stderr warnings; `--strict` makes them fail CI.

**Docs:**

- New guide page: [Generating Release Notes](/guide/changelog-generation) — full walkthrough of the feature, the LLM-prompt workflow, and CI integration.
- [`gpc changelog` reference](/commands/changelog) now documents both subcommands with options table and exit codes.

**Tests:** 1,941 → 1,978 (+37).

**Endpoint count:** unchanged at 217.

---

## v0.9.60

Smarter tab-completion. The bash, zsh, and fish scripts now fill in live values for `--profile`, `--app`, and `--track` at TAB time by consulting your config and the `gpc status` cache (no API calls, under 150ms cold). Homebrew installs the completion files automatically, so `brew install yasserstudio/tap/gpc` means TAB completion works in a fresh shell with no setup.

**New:**

- feat(cli): tab-completion resolves `--profile`, `--app` / `--apps`, and `--track` to live values from your config and status cache. Hit TAB after any of these flags and you get the right candidates, not filesystem entries.
- feat(cli): Homebrew installs now ship completion files for bash, zsh, and fish automatically. No `eval "$(gpc completion zsh)"` step needed.
- feat(cli): zsh completion upgraded to a real `_arguments` integration. Flags with `.choices()` menu-complete as option specs, and dynamic flags route through helper functions with proper candidate descriptions.

**Fixed:**

- fix(e2e): `gpc doctor` e2e test no longer flakes on cold networks. The test's 5s vitest ceiling was too tight for the command's real DNS + HTTPS checks; raised to 20s to match observed latency.

**Security:**

- Prototype-pollution sanitization now applies to all JSON parsed by the completion handler (config + status cache), matching the guard already in place for `loadConfig()`.
- Bash-choice values are escaped when emitted into `compgen -W` lists, so future flags declared with spaces or shell metacharacters in `.choices()` can't split into extra tokens.

**217 API endpoints · 1,941 tests**

## v0.9.59

Hotfix for v0.9.58. `gpc vitals lmk` was returning 404 because the metric set name shipped with the wrong identifier. Caught by live smoke against a production profile immediately after release; v0.9.59 is the corrected build, verified live.

**Fixed:**

- fix(api): `lmkRateMetricSet` is the correct Google Play Developer Reporting API resource name (v0.9.58 used a non-existent `lowMemoryKillerRateMetricSet`).
- fix(core): metric list aligned with Google's actual response — `userPerceivedLmkRate`, `userPerceivedLmkRate7dUserWeighted`, `userPerceivedLmkRate28dUserWeighted`, `distinctUsers`. v0.9.58's bare `lmkRate*` variants were also wrong.

**217 API endpoints · 8 VitalsMetricSet variants**

## v0.9.58

QoL and discoverability release. Upgrades shell completion from a hand-maintained tree to an introspection-based generator (new commands auto-complete, constrained flag values surface via TAB) and fixes a long-standing `gpc vitals lmk` bug that was returning the wrong metric.

**Fixed:**

- **breaking(cli): `gpc vitals lmk` rewired to a different metric set.** Before v0.9.58 this command returned stuck-background-wakelock data labeled as LMK. v0.9.58 shipped with the wrong endpoint identifier and 404'd; **v0.9.59 is the corrected, working build** (queries `lmkRateMetricSet`, returns `userPerceivedLmkRate` and weighted variants). If you built dashboards or CI thresholds against the pre-v0.9.59 output, expect different values.
- fix(cli): `gpc vitals compare <metric>` and `gpc vitals watch --metric <name>` now accept `wakeup`, `lmk`, and `error-count` (previously threw "Unknown metric" for these).
- fix(cli): `vitals lmk` threshold config key corrected from `stuckWakelockRate` to `lmkRate`.

**New:**

- feat(cli): shell completion now introspects the live Commander tree. New commands and plugin-registered commands complete automatically; generator edits are no longer required on every CLI addition.
- feat(cli): completion scripts surface constrained flag values. Options registered with `.choices()` now emit their candidate values in all four shell outputs — `gpc publish --track=<TAB>` suggests `internal alpha beta production` when authors wire up choices.
- feat(api): LMK metric set added to `VitalsMetricSet` (corrected in v0.9.59 to `lmkRateMetricSet` with metrics `userPerceivedLmkRate`, `userPerceivedLmkRate7dUserWeighted`, `userPerceivedLmkRate28dUserWeighted`, `distinctUsers`).

**217 API endpoints · 8 VitalsMetricSet variants**

## v0.9.57

API correctness pass: 3 bug fixes, 2 new endpoints, 1 new command, and a full type completeness audit against Google's discovery document. Live-tested against production apps.

**Fixed:**

- fix(api): `apprecovery.cancel` and `apprecovery.deploy` used singular URL path (`/appRecovery/`), now plural (`/appRecoveries/`) matching Google's API
- fix(api): `dataSafety.update` used HTTP PUT, now POST per Google's spec
- fix(api): removed `dataSafety.get` (no Google endpoint exists; CLI already guarded against this)
- fix(core): `gpc vitals error-count` now auto-includes the required `reportType` dimension

**New:**

- feat(cli): `gpc vitals error-count` command queries the `errorCountMetricSet` (error report counts broken down by ANR/CRASH)
- feat(api): OTP offer `activateOffer` and `deactivateOffer` methods (subscription offers had these, one-time product offers didn't)
- feat(api): `DeveloperLevelPermission` type (19 values with `_GLOBAL` suffix)
- feat(api): `AppLevelPermission` type (15 values)
- feat(api): `SubscriptionState` union type (9 values including `PENDING_PURCHASE_CANCELED`)
- feat(api): `OneTimeOfferState` adds `INACTIVE_PUBLISHED`, `OneTimeProductAvailability` enum (5 values)

**217 API endpoints · 1,866 tests**

## v0.9.56

**First Android publishing CLI with Managed Google Play support.** Rewrote the `gpc enterprise` surface end-to-end against the [Play Custom App Publishing API](https://developers.google.com/android/work/play/custom-app-api) and bundled two polish fixes discovered during the release smoke test.

**Managed Google Play (new):**

- feat(cli): `gpc enterprise publish <bundle>` — create and publish a private custom app to Managed Google Play in one command. First Android publishing CLI to support this API. Fastlane doesn't. gradle-play-publisher doesn't.
- feat(cli): `gpc enterprise create --bundle <path>` — explicit-arg version of publish
- feat(cli): repeatable `--org-id` / `--org-name` flags for target enterprise organizations at create time
- feat(cli): permanent-private confirmation prompt before create/publish, skippable with `--yes` in CI
- feat(cli): `gpc doctor` probes the Play Custom App Publishing API and flags missing permissions or a disabled API in your Google Cloud project
- feat(docs): new walkthrough [Publishing to Managed Google Play](../guide/enterprise-publishing) — from account setup to CI/CD, including a GitHub Actions example
- feat(api): new `HttpClient.uploadCustomApp<T>` multipart resumable upload helper
- feat(api): new `ResumableUploadOptions.initialMetadata` option — lets the initial resumable-session POST carry JSON metadata alongside the binary upload

**Fixed:**

- fix(enterprise): the entire `gpc enterprise` command has been fiction since it shipped. It called nonexistent URLs, wrapped a nonexistent list method, missed the required multipart binary upload entirely, and taught users the wrong parameter semantics. Every layer is now correct. If you tried `gpc enterprise` before and hit confusing errors, it should just work now.
- fix(cli): `gpc enterprise` docs were telling users the wrong thing about `--org`. It was never a Google Workspace or Cloud Identity organization ID — it was always a developer account ID from the Play Console URL. The parameter is now named `--account` (with `--org` as a deprecation alias) and the docs explain the correct value.
- fix(cli): the permanent-private confirmation prompt now validates numeric account IDs _before_ printing the warning block, so a malformed `--account` value errors immediately instead of asking you to confirm against the wrong target.
- fix(cli): `gpc doctor` HTTPS probe no longer reports false-positive "self-signed certificate" failures on Google API hosts. The probe now uses `fetch()` so it exercises the same HTTP stack as every real API call (honoring HTTPS_PROXY, extra CAs, and undici dispatchers). Environments with corporate TLS interception now get accurate doctor results.

**Deprecated:**

- `gpc enterprise --org` renamed to `--account`. `--org` still works in v0.9.56 with a deprecation warning on every use. Will be removed in a future version.

**Removed:**

- `gpc enterprise list` — Google's Play Custom App Publishing API has no list method. Private apps created via this API appear in your regular developer account alongside public apps; use `gpc apps list` to find them. The removed subcommand now errors with a clear message pointing to the replacement.

**216 API endpoints · 1,892 tests**

## v0.9.55

API freshness audit and a multi-profile bug fix.

**API type corrections (synced with Jan 2026 Google Play API release notes):**

- fix(api): `offerPhase` field now matches the official spec — it is a union object on `SubscriptionPurchaseLineItem` (not a string, and not present on the `SubscriptionPurchaseV2` root)
- feat(api): `revokeSubscriptionV2` now accepts a typed request body with `revocationContext` (union of `fullRefund`, `proratedRefund`, `itemBasedRefund`). `itemBasedRefund.productId` targets a single add-on for refund
- feat(api): `acknowledgeSubscription` body now includes `externalAccountId` (optional) — links a resubscription purchase to a user identifier
- docs(api): clarified that `subscriptionsv2.defer` automatically defers all line items for subscriptions with add-ons — no request-shape change needed

**CLI fix:**

- fix(cli): `--profile` / `-p` global flag is now correctly applied. Previously, commands always used the default profile even when `--profile <name>` was passed. Multi-profile workflows (one profile per app) now work as documented

**215 API endpoints · 1,882 tests** (at time of v0.9.55 release)

## v0.9.54

API audit, preflight hardening, and new resources.

**Bug fixes (API audit):**

- fix(api): OTP offer URLs now use correct `/purchaseOptions/{id}/offers/` path (was missing purchaseOptions segment)
- fix(api): `onetimeproducts.create` now uses PATCH with `allowMissing=true` (official API has no POST create)
- fix(api): removed phantom `refundSubscriptionV2` endpoint (does not exist in Google Play API). Use `gpc purchases orders refund` instead
- fix(api): removed phantom `users.get` endpoint (no GET method on users resource). Now filters from `users.list`
- fix(api): removed standalone `purchaseOptions` resource (phantom API, does not exist at top level)
- fix(core): `getUser` now paginates all pages instead of only checking the first page
- fix(core): OTP offer update mask no longer leaks `purchaseOptionId` or `packageName` into API requests
- fix(core): manifest parser now extracts compiled primitive values (booleans, integers) for robustness
- fix(core): AAB reader .so header extraction now destroys stream early instead of decompressing full files

**New preflight rules:**

- feat(preflight): 16KB page size alignment scanner -- checks ELF LOAD segments in native libraries (enforced by Google Play since Nov 2025). Downgrades to warning when `android:pageSizeCompat` is set
- feat(preflight): exported-without-permission scanner -- flags components with `exported=true` but no `android:permission` attribute

**New API methods:**

- feat(api): OTP offer batch operations -- `cancelOffer`, `batchGetOffers`, `batchUpdateOffers`, `batchUpdateOfferStates`, `batchDeleteOffers`
- feat(api): OTP purchase option batch operations -- `batchDeletePurchaseOptions`, `batchUpdatePurchaseOptionStates`
- feat(api): subscription offers `batch-get` and `batch-update-states` CLI commands
- feat(api): `edits.testers.patch` (partial update alongside existing PUT)
- feat(api): `inappproducts.patch` (PATCH partial update, distinct from PUT full replace)
- feat(api): `systemApks` resource -- `create`, `list`, `get`, `download` for OEM pre-install APKs

**215 API endpoints · 1,874 tests** (at time of v0.9.54 release)

---

## v0.9.53

Preflight scanner reliability on Flutter and large AABs, plus batch price migration API.

- Preflight manifest parser no longer overflows on large AABs (protobuf schema aligned with official AAPT2 Resources.proto)
- Preflight attribute lookup is now name-based instead of resource ID-based (eliminates false positives on Flutter and newer AGP builds)
- New API method: `subscriptions.batchMigratePrices` for batch base plan price migration (up to 100 per request)

**209 API endpoints · 1,869 tests**

---

## v0.9.52

Fix for rejected app workflow discovered during live testing.

- `--changes-not-sent-for-review` now works correctly (was blocked by `edits.validate` failing before `edits.commit`)
- `gpc publish --dry-run` now passes `--mapping-type`, `--device-tier-config`, and commit flags through
- `gpc testers import` now accepts `--changes-not-sent-for-review` and `--error-if-in-review`
- Expansion file upload validates API response instead of silently returning undefined

**208 API endpoints · 1,863 tests**

---

## v0.9.51

API completeness pass: missing Google Play API parameters and new resources.

### New API Parameters

- `--changes-not-sent-for-review` flag on all edit-committing commands (required for rejected apps)
- `--error-if-in-review` flag to fail fast instead of silently cancelling in-progress reviews
- `--mapping-type` flag: upload native debug symbols (`nativeCode`) in addition to ProGuard maps
- `--device-tier-config` flag: target a device tier config at bundle upload time
- `allowMissing` and `latencyTolerance` on subscription, offer, and one-time product patch endpoints
- `pageSize` / `pageToken` pagination on `oneTimeProducts.list`
- `startIndex` on `reviews.list`
- Configurable `regionsVersion` on all monetization create endpoints (was hardcoded)
- `regionsVersion` + `latencyTolerance` on `basePlans.migratePrices` request body
- `countryTargeting` added to `Release` type

### New Resources

- `edits.expansionfiles` resource: `get`, `update`, `patch`, `upload` for legacy OBB files

### Type Safety

- `ProductUpdateLatencyTolerance` union type (was bare `string`)
- `MutationOptions` shared type for `allowMissing` + `latencyTolerance`
- `DeobfuscationFileType` used throughout (removes unsafe cast)
- `DEFAULT_REGIONS_VERSION` constant (was hardcoded 8 times)

**208 API endpoints · 1,860 tests** (as of v0.9.51)

---

## v0.9.50

Security hardening, supply chain protection.

### Supply Chain

- Socket.dev CI scan blocks PRs with critical supply chain alerts
- Socket.dev GitHub App provides inline PR comments for risky dependencies
- `socket.yml` config for malware, typosquat, and install script detection
- `min-release-age=7` in `.npmrc` blocks packages published less than 7 days ago
- SBOM (CycloneDX) generated and archived on every npm release
- Production dependency audit (`pnpm audit`) runs on every pull request

### CI Hardening

- All GitHub Actions pinned to commit SHAs across 6 workflows
- `Socket Security` added as required status check on `main`
- Dependabot restricted to direct dependencies only
- Explicit least-privilege permissions on all CI jobs

### Fix

- `gpc docs` now covers all 70 documentation topics (was 12)

### Docs

- 12-layer supply chain protection table in [security docs](/advanced/security)
- CODEOWNERS expanded for security-sensitive paths
- Referrer-Policy header on documentation site
- `pnpm audit` and `pnpm security:check` scripts for local security review

---

## v0.9.49

Developer verification awareness, copy alignment.

### New Command

- `gpc verify` — Android developer verification status, enforcement deadlines, and resources. Supports `--open` and `--json`.

### Developer Verification

- `gpc doctor` warns about September 2026 verification enforcement deadline (BR, ID, SG, TH)
- `gpc status` shows verification reminder footer in table output
- `gpc preflight` shows post-scan reminder about app registration requirements
- New [Developer Verification guide](/guide/developer-verification) — Google's 2026 rollout, timeline, requirements

### Docs

- Consistent "free to use" copy across all public pages (README, docs index, FAQ, installation)
- FAQ structured data schema corrected
- New [`gpc verify` command reference](/commands/verify)

### Housekeeping

- pnpm 9.15.9 → 10.33.0

---

## v0.9.48

Onboarding polish, safety confirmations, pager for long lists.

### Safety

- Confirmation prompts added to subscription cancel, revoke, and cancel-v2 — all destructive purchase commands now require `[y/N]` before executing (skip with `--yes`)

### Doctor

- `gpc doctor --fix` expanded with 3 new handlers — version check suggests update, auth check guides to login, config-keys fix removes unrecognized keys

### Auth Setup

- `gpc auth setup-gcp --key <path>` validates service account JSON, auto-authenticates, and saves to config
- Auto-detects common key file paths when no `--key` flag provided

### Pager

- `tracks list`, `releases status`, `subscriptions list`, and `audit list` now auto-pipe to `$PAGER` when output exceeds terminal height

### Fix

- `--status draft` correctly reflected in dry-run preview output

---

## v0.9.47

API completeness, bug fixes, RTDN, rate limiter rewrite.

### Bug Fixes

- **Bug AC**: `gpc changelog --version` renamed to `--tag` — Commander.js global `--version` flag was intercepting the subcommand option
- **Bug AD**: `gpc releases upload app.apk` now uses the correct `edits.apks.upload` endpoint instead of sending APKs to the bundles endpoint
- **Bug AD**: `gpc preflight app.apk` now supports APK files (reads manifest from root instead of `base/manifest/`)
- **Bug Q**: `gpc vitals crashes/anr/wakeup/lmk` and `gpc anomalies list` now degrade gracefully when the Reporting API is disabled (403), instead of throwing a raw error
- `gpc status --watch 5` now exits with code 2 (usage error), consistent with other validation errors
- `gpc bundle analyze app.apk --output json` type field no longer null

### New Commands

- `gpc rtdn status` — check Real-Time Developer Notification topic configuration
- `gpc rtdn decode <payload>` — decode base64 Pub/Sub notification payloads
- `gpc rtdn test` — guidance for testing RTDN setup

### New Features

- **APK upload**: `gpc releases upload app.apk` auto-detects format and uses the correct API endpoint
- **Draft releases**: `--status draft` flag on `gpc releases upload` and `gpc releases promote`
- **Reviews `--all`**: auto-pagination fetches all pages instead of just the first 10
- **Reply validation**: `gpc reviews reply` validates 350-character limit before sending
- **Voided purchases**: `--type` flag (include subscription voids), `--include-partial-refunds` flag
- **Doctor**: developer ID format validation check
- **Concurrent edit warning**: warns when CLI operations may conflict with Play Console edits

### API Client

- 10 new batch monetization endpoints: OTP batch-get/update/delete, subscription base-plan batch states, offer batch-get/update/update-states
- `edits.apks.upload` and `edits.apks.list` wired
- `?uploadType=media` added to simple uploads (spec compliance)

### Rate Limiter Rewrite

- Replaced ad-hoc rate limiter (5 endpoints covered) with Google's actual 6-bucket model at 3,000 queries/min each
- All API calls automatically rate-limited based on resource type (edits, purchases, reviews, reporting, monetization, default)

### Spec Alignment

- `qa` added to standard track validation
- `google_play_games_pc:` form factor tracks added
- `VoidedPurchase` type: added `kind` and `voidedQuantity` fields
- `ApksListResponse` type added

---

## v0.9.46

Deep code review, error handling overhaul, doctor enhancements, API catch-up.

### Error Handling

- Removed 210 `process.exit()` calls across 39 command files — all errors now propagate to the global error handler for consistent formatting, JSON mode support, and plugin hook compatibility
- Shared helpers (`resolvePackageName`, `readJsonFile`, `requireOption`) throw typed errors instead of exiting directly

### `gpc doctor` — 10 New Checks

- GPC version check (npm registry)
- HTTPS connectivity probe with latency
- App access verification (tests edit create/delete on configured app)
- Service account key age warning (>90 days)
- Conflicting credential sources detection
- Config unknown keys validation
- Token cache health check (fixable via `--fix`)
- Disk space check
- CI environment detection
- DNS latency measurement

### `gpc update` Fixes

- GitHub 403 rate limit properly detected (checks `x-ratelimit-remaining` header)
- `GITHUB_TOKEN` env var supported as fallback for CI
- Binary download auth headers, stale file cleanup

### Auth & Onboarding

- `auth login` verifies token works before confirming, supports `--json` output
- `auth logout --profile <name>` clears specific profile
- SA paths saved as absolute (no CWD-dependent resolution)
- First-run banner suppressed on setup commands

### API Client — 7 New Endpoints (204 total)

- `releases.list` — release lifecycle states (DRAFT, IN_REVIEW, PUBLISHED)
- `tracks.patch` — partial track updates
- `subscriptions.batchGet` / `batchUpdate` — batch operations
- `purchases.acknowledgeSubscription` — v1 subscription acknowledge
- `inappproducts.batchDelete` — batch IAP deletion

### Status Improvements

- `--since-last` diff embedded in JSON output
- Version diff uses production track
- Watch loop SIGINT cleanup

**204 API endpoints · 1,845 tests** (as of v0.9.47)

---

## v0.9.45

_March 2026_

- fix: `gpc changelog` no longer crashes on invocation (was missing config initialization)
- fix: `gpc changelog` now exits with code 4 on API errors (was 1) and validates `--limit` input
- fix: `gpc preflight` AAB manifest parsing — changed protobufjs import for correct ESM/CJS interop; broadened manifest parse fallback to catch all errors gracefully
- fix: image export now validates HTTP response before writing files
- fix: sensitive data redaction now covers non-string values (objects, numbers, arrays)
- fix: train gate failures now use proper error codes and exit code 6 (was plain Error)
- fix: profile resolution now errors when profiles are defined but requested profile is missing
- fix: TypeScript errors in `config init` and `train` commands (missing `GpcConfig` type import)
- fix: URL parameters in Games API client now properly encoded
- fix: train state file path handling uses `path.dirname()` instead of string manipulation
- fix: `getProductV2` now hits correct v2 API path (`purchases/productsv2/tokens/{token}`) — was incorrectly using v1 path
- fix: `orders:batchGet` URL casing corrected to match Google API convention
- fix: `Order.orderHistory` type restructured to match Google API (individual event fields, not generic array)
- security: plugin trust check uses explicit first-party allowlist instead of `@gpc-cli/` prefix match (module-level constant)
- feat: `gpc orders get <order-id>` — retrieve order details (new Orders API, May 2025)
- feat: `gpc orders batch-get --ids <csv>` — batch retrieve up to 1000 orders (with client-side validation)
- feat: `gpc purchases product get-v2 <token>` — v2 product purchases with multi-offer OTP support (Jun 2025)
- feat: `gpc purchases subscription cancel-v2` — v2 cancel with cancellation type parameter (Sep 2025)
- feat: `gpc purchases subscription defer-v2` — v2 defer supporting add-on subscriptions (Jan 2026)
- feat: expanded `SubscriptionPurchaseV2` type with 13 new fields (offerPhase, canceledStateContext, priceStepUpConsentDetails, latestSuccessfulOrderId, and more)
- fix: removed incorrect deprecation warnings from `cancelSubscription` and `deferSubscription` (v1) — these are NOT deprecated per Google's May 2025 deprecation notice; only `subscriptions.get`, `subscriptions.refund`, and `subscriptions.revoke` are deprecated

---

## v0.9.44

_March 2026_

- feat: `gpc changelog` — view release history from the terminal. Table view, detail view, JSON output. No auth required.
- fix: `gpc preflight` no longer crashes on large/complex AABs — manifest parse errors emit a warning and skip manifest-dependent scanners. Other scanners still run.

---

## v0.9.43

_March 2026_

- fix: **resumable uploads now work** — Node.js `fetch` was following HTTP 308 as a redirect (RFC 7238), breaking Google's "Resume Incomplete" protocol on every chunked upload. Added `X-GUploader-No-308` header (same fix as Google's official Go client library).
- fix: upload completion detection — when the final chunk response is lost to a timeout, GPC queries the server to confirm and recover the bundle resource.
- fix: upload progress queries now have a 30-second timeout (were unbounded)
- fix: malformed server responses during upload no longer crash with a raw `SyntaxError`
- feat: 12 smart error messages for common API failures — duplicate version code, version code too low, package mismatch, app not found, insufficient permissions, edit conflict, bundle too large, invalid bundle, track not found, release notes too long, rollout already completed, edit expired. Each with actionable fix commands.

---

## v0.9.42

_March 2026_

- fix: upload completion detection (partial fix — root cause found in v0.9.43)
- feat: smart error messages (shipped in v0.9.42, documented in v0.9.43 release)

---

## v0.9.41

_March 2026_

- fix: `gpc vitals lmk` and `gpc vitals memory` — 400 INVALID_ARGUMENT (wrong metric field names since v0.9.36)
- fix: `gpc releases notes get` — now shows notes for completed releases
- fix: `gpc subscriptions list` — shows "No subscriptions found." when empty
- refactor: extracted duplicate `resolvePackageName` and `getClient` across 21 CLI files (-183 lines)

---

## v0.9.40

_March 2026_

- fix: `gpc init --ci-template` renamed from `--ci` to avoid collision with global `--ci` flag
- fix: `gpc feedback --print` showed `[object Object]` for audit log command args
- fix: `gpc releases promote --notes` + `--copy-notes-from` now exits 2 as mutually exclusive

---

## v0.9.39

_March 2026_

### Preflight Compliance Scanner

Scan your AAB against Google Play policies before uploading — entirely offline, no API calls, no bundletool, no Java.

- feat: `gpc preflight app.aab` — run all 9 scanners in parallel
- feat: `gpc preflight manifest app.aab` — target SDK, debuggable, testOnly, cleartext traffic, missing `exported`, foreground service types
- feat: `gpc preflight permissions app.aab` — 18 restricted permissions (SMS, call log, background location, photo/video, and more)
- feat: `gpc preflight metadata <dir>` — store listing character limits, missing title, screenshots, privacy policy URL
- feat: `gpc preflight codescan <dir>` — hardcoded secrets (AWS, Google, Stripe), non-Play billing SDKs, tracking SDKs
- feat: 64-bit native library compliance (arm64-v8a required if armeabi-v7a present)
- feat: Policy heuristics — Families/COPPA, financial apps, health apps, UGC, overlay permissions
- feat: App size analysis with download size warnings and per-category breakdown
- feat: `.preflightrc.json` for custom thresholds, allowed permissions, disabled rules, severity overrides
- feat: `--fail-on <severity>` for CI gating (exit code 6 on threshold breach)

### New Commands

- feat: `gpc init` — scaffold `.gpcrc.json`, `.preflightrc.json`, metadata directory, and CI templates (GitHub Actions, GitLab CI) in one command
- feat: `gpc diff` — read-only preview of release state across all tracks, track-to-track comparison (`--from`/`--to`), and local vs remote metadata diff (`--metadata`)
- feat: `gpc releases count` — aggregate release stats per track with status breakdown

### Release Notes

- feat: `--copy-notes-from <track>` on `gpc releases upload` and `gpc releases promote` — copy release notes from another track's latest release

### Status Improvements

- feat: `--review-days <n>` — configurable reviews window (was hardcoded to 30 days)
- feat: `--threshold crashes=1.5,anr=0.5` — one-off threshold overrides from CLI (percent values)
- feat: Watch mode footer now shows elapsed time and live countdown: `Fetched 45s ago · refreshing in 15s`

### Other Improvements

- feat: `gpc feedback` now includes last 3 commands from audit log, shell info, CI detection, and a `--print` flag for CI environments
- feat: `gpc releases promote` auto-retries once on 409 Conflict (stale edit) — reduces failed CI runs

### Bug Fixes

- fix: `gpc diff --from/--to` would crash on track-to-track comparison (type mismatch in return value)
- fix: `--review-days` accepted invalid values (now validates like `--days`)

---

## v0.9.38

_March 2026_

**Resumable Uploads**

- feat: Google-recommended resumable upload protocol for AAB/APK uploads — files are streamed in 8 MB chunks instead of buffering the entire file in memory
- feat: Automatic resume on failure — interrupted uploads resume from the last successful byte using the session URI (valid for 1 week)
- feat: Real-time upload progress bar with byte-level tracking, throughput, and ETA: `████████░░░░ 58% 120/207 MB 2.4 MB/s ETA 36s`
- feat: Files under 5 MB automatically use simple upload (less overhead); files >= 5 MB use resumable upload
- feat: New env vars: `GPC_UPLOAD_CHUNK_SIZE` (chunk size in bytes, must be multiple of 256 KB) and `GPC_UPLOAD_RESUMABLE_THRESHOLD` (file size threshold for resumable upload)

**Google Best Practices Compliance**

- fix: Upload file size limits corrected to match Google's API limits — AAB max raised from 500 MB to **2 GB**, APK max raised from 150 MB to **1 GB**
- fix: File validation now reads only 4 bytes for magic number check instead of loading the entire file into memory
- fix: HTTP 408 (Request Timeout) is now retried — previously only 429 and 5xx were retried
- fix: Default max retries raised from 3 to **5** (Google recommends 5–10)
- feat: Reporting API rate limiting — new `reporting` bucket enforces Google's 10 queries/sec limit on all vitals/metrics endpoints
- feat: Edit session expiry warning — warns when an edit is within 5 minutes of expiring before starting long operations
- feat: `getSubscriptionV1()` now emits a `DeprecationWarning` — Google deprecated `purchases.subscriptions.get` (shutdown August 2027), recommending `getSubscriptionV2()` instead
- fix: `inappproducts.list` no longer sends deprecated `maxResults` parameter — Google ignores it; only `token` (pageToken) is used for pagination

**Bug Fixes**

- fix: `gpc quickstart` exits 1 even when `gpc doctor` passes — was spawning `node <bun-binary> doctor` which fails on Homebrew/binary installs; now spawns `gpc doctor` directly **(Bug M)**
- fix: `gpc vitals lmk` and `gpc vitals memory` — 400 INVALID_ARGUMENT from API; added base `stuckBackgroundWakelockRate` metric alongside the weighted variants **(Bug H)**
- fix: `gpc vitals crashes/anr/wakeup/battery` table headers showed array indices (`0`, `1`, `2`) instead of metric names — added defensive handling for array-format API responses **(Bug T)**
- fix: `gpc vitals startup` — 400 INVALID_ARGUMENT because `startType` was rejected as invalid dimension; added `startType` to valid dimensions and auto-includes it for startup queries **(Bug U)**
- fix: `gpc pricing convert` — raw 400 FAILED_PRECONDITION on apps with no monetization; now shows friendly error message **(Bug R)**
- fix: `gpc releases notes get` — improved empty-notes message for completed releases with hint to use `gpc releases diff` **(Improvement S)**

---

## v0.9.37

_March 2026_

**Security**

- fix: `gpc plugins install/uninstall` — replaced `execSync` with shell string interpolation with `spawnSync` using array arguments, eliminating command injection risk when plugin names contain shell metacharacters

**Code Quality**

- fix: Renamed internal `PlayApiError` class in `@gpc-cli/api` (was `ApiError`) to eliminate naming collision with `@gpc-cli/core`'s `ApiError` — no user-facing behavioral change
- fix: `runWatchLoop()` validation now throws instead of calling `process.exit(2)` — core packages should not exit the process directly
- fix: `@gpc-cli/auth` workspace dependency specifier changed from `workspace:^` to `workspace:*` — consistent with all other internal workspace packages

---

## v0.9.36

_March 2026_

**Bug Fixes**

- fix: `gpc vitals lmk` — correct metric names to `stuckBackgroundWakelockRate7dUserWeighted` / `28dUserWeighted`; base metric name was rejected by the API with 400 INVALID_ARGUMENT
- fix: `gpc quickstart` — removed `--quiet` flag from internal `doctor` subprocess; Commander treated it as an unknown subcommand option causing exit 1 even when all checks passed
- fix: `gpc quota usage` — output now matches `quota status` format; `topCommands` no longer renders as `[object Object]`

**Security**

- fix: Desktop notification command injection — `sendNotification` now uses `execFile` with array arguments instead of `execSync` with a shell string; eliminates shell injection via notification title/body on all platforms

---

## v0.9.35

_March 2026_

**Bug Fixes**

- fix: `gpc version` reports `0.0.0` on npm install — `__GPC_VERSION` is now injected at build time via tsup `define`
- fix: Stale edit session after crash — detects `FAILED_PRECONDITION: edit has expired` and auto-retries with a fresh edit
- fix: `gpc vitals lmk` — dedicated function with correct metric set and DAILY aggregation (was using wrong metrics from `memory`)
- fix: Windows install gap — `scripts/install.sh` now detects MINGW/MSYS/CYGWIN; new PowerShell installer `scripts/install.ps1` with SHA-256 verification

**Terminal UX**

- feat: Terminal-width-aware table columns — widths scale with `process.stdout.columns` instead of a fixed 60-char cap
- feat: Numeric cells (counts, percentages, version codes) right-aligned in all tables
- feat: Bold headers and `─` separator line in table output
- feat: Spinner on `gpc status` while parallel API calls run

**Onboarding**

- feat: `gpc auth login` interactive wizard — prompts for auth method, credentials path, profile name, and package when no flags given
- feat: `gpc quickstart` — 4-step guided setup: check config, verify credentials, confirm package, run doctor; shows next steps
- feat: `gpc auth setup-gcp` — step-by-step service account creation guidance

**Listing Text Optimization**

- feat: `gpc listings lint` — local lint against Play Store character limits (title 30, shortDesc 80, fullDesc 4000)
- feat: `gpc listings analyze` — live analysis of remote listings with locale coverage check
- feat: `gpc listings push` preflight gate — aborts if any field exceeds limit (override with `--force`)
- feat: Enhanced `gpc listings diff` — word-level inline diff for fullDescription, `--lang` filter

**New Commands**

- feat: `gpc grants` — standalone per-app grant management: `list`, `create`, `update`, `delete`
- feat: `gpc reviews analyze` — local sentiment analysis: topic clustering, keyword frequency, rating distribution
- feat: `gpc vitals compare-versions <v1> <v2>` — side-by-side crash/ANR/startup/rendering comparison
- feat: `gpc vitals watch --auto-halt-rollout` — continuous monitor that halts rollout on threshold breach
- feat: `gpc train` — config-driven staged rollout pipeline with vitals gates and delay scheduling
- feat: `gpc quota` — API quota usage tracking from audit log
- feat: `gpc subscriptions analytics` — active/draft/inactive plan counts, offer totals
- feat: `gpc games` — Play Games Services: leaderboards, achievements, events
- feat: `gpc enterprise` — Managed Google Play: create and list private enterprise apps
- feat: `gpc doctor --fix` — auto-fix failing checks (permissions, missing directories, config init)

**Ecosystem**

- feat: `gpc --apps <csv>` global flag for multi-app operations
- feat: `gpc plugins search` — search the GPC plugin registry
- feat: `gpc plugins install <name>` — install and approve a plugin from npm
- feat: `gpc plugins uninstall <name>` — uninstall and revoke a plugin
- feat: `gpc bundle analyze --top <n>` — show top N largest files
- feat: `gpc bundle analyze --config .bundlesize.json` — check against per-module size thresholds
- feat: Pager support — long lists auto-pipe to `$PAGER` when output exceeds terminal height

**Other**

- feat: `gpc purchases subscription refund <token>` — refund a subscription using v2 API
- feat: Color output on `gpc validate` — pass shows `✓` in green, fail `✗` in red

**Stats:** 1,536 tests · 7 packages · 187+ API endpoints

---

## v0.9.34

**Bug Fixes**

- fix: `gpc iap batch-get` — replaced 403 crash with a proper deprecation notice; the underlying Google endpoint is permanently blocked. Use `gpc iap get <sku>` or `gpc iap list` instead
- fix: `gpc migrate fastlane` — warns before overwriting an existing `.gpcrc.json`; aborts unless `--yes` is passed

**Color Output**

- feat: `✓` green, `✗` red, `⚠` yellow indicators across `vitals`, `doctor`, `status`, and `validate`
- feat: Track status colors — `inProgress` green, `halted` red, `draft` dim
- feat: Diff coloring — additions green, removals red in `listings diff` and `releases diff`
- feat: `NO_COLOR` / `FORCE_COLOR` environment variable support; `--no-color` now also sets `NO_COLOR=1`

**Onboarding**

- feat: First-run banner — any command shows `✦ First time? Run gpc config init to get set up.` when no config is found
- feat: Auth errors (403/401) now append `→ Run gpc doctor to diagnose your credentials.`
- feat: `gpc config init` automatically runs `gpc doctor` inline on completion
- feat: `gpc doctor` success now prints `✓ Ready. Try: gpc status`

**New Commands**

- feat: `gpc reviews reply <review-id> --text "..."` — reply to a user review directly from the terminal; shows character count on success
- feat: `gpc anomalies list` — surface automatic quality spikes from the Play Developer Reporting API
- feat: `gpc vitals wakeup` — query excessive wake-up rate (battery drain signal)
- feat: `gpc vitals lmk` — query Low Memory Killer events (memory pressure signal)

**Stats:** 1,504 tests · 7 packages · 187 API endpoints

## v0.9.33

_March 2026_

- **fix: `gpc version --json` outputs structured JSON** — was printing plain version text regardless of the flag; now returns `{ version, node, platform, installMethod }` as JSON
- **fix: `GPC_DEBUG=1` no longer causes intermittent "too many arguments" errors** — debug mode was injecting `--verbose` into `process.argv` before command parsing, which could corrupt subcommand routing
- **fix: `--vitals-gate` with `--dry-run` now warns instead of silently skipping** — combining the two flags previously gave no indication the gate wasn't running; now prints a warning to stderr
- **docs: product name updated to "GPC — Google Play Console CLI"** — README, docs site, npm package descriptions, `gpc --help`, and GitHub repo metadata
- 1,467 tests

## v0.9.32

_March 2026_

- **feat: live upload progress bar** — `gpc releases upload` now shows a live progress line during AAB uploads: `Uploading my-app.aab  22.1 / 58.7 MB  (38%)`
- **feat: `gpc releases notes get`** — reads release notes per track and language directly from the Play Console
- **feat: `--vitals-gate` on rollout increase** — `gpc releases rollout increase --vitals-gate` halts the rollout if the crash rate exceeds your configured threshold, preventing a bad build from reaching more users
- **feat: "Did you mean?" suggestions** — mistyped commands now show the closest match: `Unknown command "releses". Did you mean "releases"?`
- **feat: `gpc version --json`** — outputs structured version and install info (version, installMethod, platform, node) as JSON
- **feat: `gpc cache`** — manage status, token, and update-check cache: `gpc cache list`, `gpc cache clear`, `gpc cache clear --type token`
- **feat: `gpc auth token`** — prints the current access token to stdout (useful for scripting and debugging)
- **feat: `gpc feedback`** — opens a pre-filled GitHub issue in your browser with system diagnostics attached
- **feat: `GPC_DEBUG` and `GPC_NO_COLOR` environment variables** — `GPC_DEBUG=1` enables verbose debug output; `GPC_NO_COLOR=1` disables ANSI color
- **feat: release notes length warning** — `gpc validate` now warns when any release notes entry exceeds the Play Store's 500-character limit
- **fix: Homebrew install correctly detected when running as a compiled binary** — `gpc update` now identifies Homebrew installs even inside a compiled binary context
- **fix: `gpc releases notes set` shows redirect immediately** — the command now prints the redirect message regardless of arguments instead of silently doing nothing in some cases
- **fix: `gpc status --format summary` shows "no vitals" / "no reviews" when data is absent** — was previously blank or crashed on empty data
- **fix: `gpc update --check` always shows detected install method** — install method is now reported even when no update is available
- **fix: `gpc releases upload` rejects non-.aab / .apk files before any API call** — invalid file extensions exit 2 immediately with a clear error message
- 1,461 tests

## v0.9.31

_March 2026_

- **feat: `gpc update` shows download progress** — binary installs now display a live progress line: `Downloading gpc-darwin-arm64 (58.7 MB)  14.2 / 58.7 MB  (24%)`
- **fix: `gpc update --output json` no longer polluted by npm/brew output** — npm and Homebrew stdout is redirected to stderr in JSON mode so the machine-readable output stays parseable
- **fix: running `gpc update` no longer triggers a redundant background update check** — the passive npm registry check is now skipped entirely when the command is `update`

## v0.9.30

_March 2026_ · _Superseded by v0.9.31 — use v0.9.31 or later_

- **feat: `gpc update`** — self-update command that detects your install method (npm, Homebrew, or standalone binary) and delegates to the right mechanism automatically
- **feat: `gpc update --check`** — checks for a newer version without installing; always exits 0 (use `--output json` to parse `updateAvailable` in CI)
- **feat: `gpc update --force`** — reinstalls even when already on the latest version
- **feat: binary update checksum verification** — SHA-256 of the downloaded binary is verified against `checksums.txt` from the release before swapping the binary in place
- **fix: update notification says "Run: gpc update"** — the passive update hint shown after other commands now gives the correct command for all install methods instead of showing the npm command to Homebrew and binary users
- 1,453 tests

## v0.9.29

_March 2026_

- **fix: `gpc releases upload` / `gpc publish` abort early when file is missing** — stat preflight runs before auth is resolved, so a typo in the file path gives instant feedback (exit 2) rather than waiting for credential loading
- **fix: `gpc releases upload` spinner shows filename and size** — was always "Uploading bundle…"; now shows "Uploading my-app.aab (12.3 MB)…"
- **fix: `gpc releases status` rollout shows as percentage** — was "0.1", now "10%"
- **fix: `gpc releases status` sorts tracks by priority** — production → beta → alpha → internal by default when `--sort` is not specified
- **fix: `gpc releases promote` rejects same-track promote** — `--from internal --to internal` now exits 2 with a clear error
- **fix: `gpc releases promote --rollout` validates range** — exits 2 for values outside 1–100, same as `releases upload`
- **fix: `gpc releases rollout increase --to` validates range** — exits 2 for values outside 1–100; dry-run now shows "25%" not "25"
- **fix: `gpc releases notes set` honest error** — was silently printing "Release notes set" without calling any API; now exits 1 with a message directing you to `--notes` on `releases upload` or `publish`
- **fix: `gpc status --sections` filter applies to cached data** — sections requested at display time now filter the cached snapshot correctly (closes bug #9b introduced in v0.9.26)
- **fix: `gpc status --days` validates positive integer** — `--days 0` or `--days -1` now exits 2 before any API calls
- **fix: `gpc status --watch` warns when combined with `--since-last`** — `--since-last` is incompatible with watch mode; now prints a warning to stderr instead of silently ignoring it
- **fix: `gpc status --since-last` diff header uses relative time** — "Changes since 5h ago:" instead of "Changes since 3/17/2026, 10:42:01 AM:"
- **fix: `gpc status` header timestamps use relative time** — "fetched 5 min ago" / "cached 2h ago" instead of a full locale date string
- **fix: `gpc audit list/search` show human-readable timestamps** — table output shows "5 min ago", "14:23:45", "Mon 14:23", or "Mar 14, 2026" depending on age; JSON output preserves raw ISO strings
- **feat: `gpc docs [topic]`** — opens a specific docs page directly; `gpc docs releases` opens the releases reference, `gpc docs --list` shows all available topics
- 1,420 tests (→ 1,453 after v0.9.30–v0.9.31)

## v0.9.28

_March 2026_

- **fix: `gpc audit clear --dry-run` no longer deletes entries** — the global `--dry-run` flag was consumed by the root program before the `audit clear` subcommand action ran, making `options.dryRun` always `undefined`. Entries were deleted. Now uses `isDryRun(cmd)` to read from root opts — same fix pattern as `gpc doctor --json` in v0.9.25.
- 1,392 tests

## v0.9.27

_March 2026_

- **fix: `gpc status --sections` now filters output** — `--sections vitals` previously skipped the API calls correctly but still rendered all three sections (RELEASES, VITALS, REVIEWS). Now only the requested sections appear in both table and JSON output.
- 1,391 tests

## v0.9.26

_March 2026_

- **feat: trend arrows on vitals** — `gpc status` now shows ↑↓ next to crash rate and ANR rate, comparing the current window against the prior period so you can see at a glance if things are improving or worsening
- **feat: `--format summary`** — one-liner output for shell prompts and post-deploy hooks: `com.example.app · v142 internal · crashes 1.20% ↓ ✓ · avg 4.1★`
- **feat: `--sections <list>`** — fetch only what you need; `--sections vitals` skips the releases and reviews API calls entirely
- **feat: `--watch [N]`** — real polling loop with terminal clear, Ctrl+C to stop, min 10s interval, default 30s
- **feat: `--since-last`** — diff mode: shows version, crash rate, ANR rate, and rating deltas vs the last cached run
- **feat: `--all-apps`** — run status for all configured app profiles in one command (max 5 apps)
- **feat: `--notify`** — desktop notification on threshold breach or clear (macOS, Linux, Windows); skipped in CI; only fires on state change
- **fix: unknown vitals/reviews display** — shows `—` instead of `?`/`n/a`; renders "No vitals data available for this period" or "No reviews in this period" when there is nothing to show
- 1,388 tests

## v0.9.25

_March 2026_

- **fix: gpc publish / gpc releases upload always failed** — Google Play API returns `Bundle` directly from the upload endpoint, not wrapped in `{ bundle: Bundle }`. The client was accessing `data.bundle` (always `undefined`), throwing "Upload succeeded but no bundle data returned" on every upload even though the file transferred successfully.
- **fix: gpc doctor --json always output human-readable text** — the global `-j, --json` option on the root Commander program was consumed before the `doctor` subcommand action ran. Now reads `cmd.parent?.opts()`.
- **fix: gpc status --days N / gpc vitals compare --days N wrong date window** — Commander calls `parseInt(value, previousValue)` when a coerce function and default are both given. Using `parseInt` directly meant the default (e.g. `7`) was passed as the radix — `parseInt("7", 7)` = NaN, `parseInt("14", 7)` = 11. Now uses `(v) => parseInt(v, 10)`.
- **fix: gpc validate table output showed raw JSON** — `ValidateResult.checks[]` was passed directly to `formatOutput`, producing `JSON.stringify(...)` in table/markdown cells. Now flattens checks to rows with a separate warnings list and `Valid`/`Invalid` footer.
- **fix: JUnit name attribute showed `-` for releases status** — commands that set `name: s["name"] || "-"` produced sentinel `"-"` strings that stopped the `??` fallback chain. Now uses a loop that skips `""` and `"-"`, falling through to `track`, `versionCode`, etc.
- 1,358 tests

## v0.9.24

_March 2026_

- **Feat: gpc status** — unified app health snapshot: releases, vitals, and reviews in one command. 6 parallel API calls, results in under 3 seconds. Cached 1 hour. `--cached`, `--refresh`, `--watch <seconds>`, `--days`. Exit code 6 if any vitals threshold is breached. See [status command](/commands/status).
- **Fix: migrate rollout mapping** — `supply(rollout: "0.1")` now correctly maps to `gpc releases upload --rollout 10` (was `releases promote`)
- **Feat: migrate --dry-run** — `gpc migrate fastlane --dry-run` previews the migration plan and `.gpcrc.json` without writing any files
- **Feat: migrate conflict detection** — warns before overwriting an existing `.gpcrc.json`
- **Feat: parse warnings** — Fastlane complex Ruby constructs (begin/rescue/if/unless) now surface a warning in migration output instead of silently producing incomplete lane detection
- **Fix: validate warnings surfaced** — file validation warnings (e.g., "Large file") are now included in `ValidateResult.warnings` and shown to the user
- **Feat: git notes truncation flag** — `generateNotesFromGit` now returns `truncated: boolean`; CLI warns to stderr when release notes were trimmed
- **Fix: doctor package name check** — added Android package name format validation to `gpc doctor`
- **Feat: config init wizard** — `gpc config init` now runs a guided setup wizard with auth method selection, file existence validation, and post-init summary
- **Fix: publish rollout guard** — `gpc publish` rejects non-finite and out-of-range rollout values (< 1 or > 100) with exit code 2
- 1,355 tests

## v0.9.23

_March 2026_

- **Feat: bundle analysis** — new `gpc bundle analyze` and `gpc bundle compare` commands for zero-dependency AAB/APK size breakdown by module and category, with `--threshold` CI gate (exit code 6 on breach)
- **Fix: vitals compare 400 error** — `gpc vitals compare` now uses non-overlapping date ranges, preventing `start_time must be earlier than end_time` API errors
- **Feat: --dry-run for 4 more commands** — `tracks create`, `tracks update`, `device-tiers create`, and `internal-sharing upload` now support `--dry-run`
- **Fix: exit code consistency** — `data-safety get/export` and `reports download financial/stats` now exit 2 (usage error) instead of 1 for unsupported operations
- 1,299 tests

## v0.9.22

_March 2026_

- **Feat: table flattening audit** — `releases status`, `reviews list`, `vitals crashes/anr/overview`, `purchases get/voided`, `testers list`, `users list`, `device-tiers list` now show flat, readable columns instead of nested JSON objects
- **Feat: audit log querying** — new `gpc audit list`, `gpc audit search`, and `gpc audit clear` commands to query, filter, and manage the JSONL audit log
- **Feat: persistent vitals thresholds** — set thresholds once via `gpc config set vitals.thresholds.crashRate 2.0` — automatically checked on every `gpc vitals crashes` run (exit code 6 on breach)
- **Feat: batch IAP commands** — `gpc iap batch-get --skus sku1,sku2` and `gpc iap batch-update --file products.json` for bulk in-app product operations
- **Fix: vitals end-date freshness** — capped timeline end date to yesterday since the Reporting API data has ~1 day lag, fixing 400 errors on `vitals crashes`, `vitals anr`, and other metric queries
- 1,286 tests

## v0.9.21

_March 2026_

- **Fix: vitals crashes/anr 400 errors** — `timelineSpec` is now always included (defaults to 30 days), and each metric set uses its own valid metrics instead of hardcoded `errorReportCount`
- **Fix: reports GCS limitation** — `reports list` and `reports download` now show clear messages explaining that financial and stats reports are delivered via Google Cloud Storage, not the REST API
- **Fix: purchase-options redirect** — standalone `purchase-options` commands now redirect to `otp offers` (the correct sub-resource path)
- **Fix: pricing convert table** — correctly extracts `units`/`nanos`/`currencyCode` from the Money object instead of showing empty cells
- **Fix: subscriptions get listings** — handles array-format listings, showing language codes (`en-US, fr-FR`) instead of array indices (`0, 1, 2`)
- **Fix: generated-apks table** — flattens nested objects into readable columns (id, variantId, moduleName, sha256)
- **Fix: JUnit testcase names** — expanded fallback chain (`productId`, `packageName`, `trackId`, `region`, `languageCode`, `item-N`) instead of raw JSON dumps
- 1,276 tests

## v0.9.20

_March 2026_

- **Fix: vitals API endpoints** — corrected metric set names (`crashRateMetricSet` instead of `vitals.crashrate`) — vitals commands now work against the real Google Play Reporting API
- **Fix: upload timeout** — auto-scales based on file size (30s + 1s/MB), no more 30s hard limit; supports `--timeout` flag and `GPC_UPLOAD_TIMEOUT` env var
- **Fix: HTML error messages** — API errors returning HTML (e.g., 404 pages) are now stripped to plain text
- **Fix: data-safety get** — shows clear message that the Google Play API has no GET endpoint for data safety
- **Fix: listings push --dry-run** — no longer says "Listings pushed" in dry-run mode
- **Fix: recovery list** — requires `--version-code` (validated locally instead of sending invalid request)
- **Fix: empty output** — `otp list`, `testers list`, `device-tiers list`, `listings availability`, `vitals errors search`, and all vitals metric commands now show human-readable messages when no data
- **Fix: table formatting** — `subscriptions get`, `subscriptions offers list`, and `pricing convert` flatten nested objects for readable table output
- 1,273 tests

## v0.9.19

_March 2026_

- **Fix: OTP update regionsVersion + updateMask** — `otp update` and `otp offers update` now include `regionsVersion.version=2022/02` and auto-derived `updateMask`, matching the subscription fix from v0.9.18
- **Fix: table cell truncation** — cells wider than 60 characters are truncated with `...` in table and markdown output
- **Fix: flatten subscriptions/OTP list** — `subscriptions list` and `otp list` show readable summaries (productId, counts, state) in table/markdown output instead of nested JSON blobs
- **Fix: better JSON parse errors** — file read errors now include the filename in the error message
- **`gpc releases diff`** — compare releases between two tracks (`--from internal --to production`), showing version codes, status, rollout, and release notes differences
- **`gpc subscriptions diff`** — compare a local JSON file against the remote subscription state
- **`gpc otp diff`** — compare a local JSON file against the remote one-time product state
- 1,271 tests

## v0.9.18

_March 2026_

- **Fix: regionsVersion on subscription update** — `subscriptions update` and `offers update` now always include the `regionsVersion.version=2022/02` query param, matching the existing create behavior
- **Fix: table/markdown [object Object]** — table and markdown output formatters now render nested objects as JSON instead of displaying `[object Object]`

## v0.9.17

_March 2026_

- **Fix: subscriptions create validation** — auto-add `regionsVersion.version` query param, strip output-only fields (`state`, `archived`), auto-prefix `prorationMode` enum values
- **Fix: one-time products create** — add missing `regionsVersion.version` query param
- **Client-side validation** — benefits max 4, description max 80 chars, `gracePeriodDuration` + `accountHoldDuration` must sum to P30D–P60D, `Money.units` coerced to string
- **`subscriptions create --activate`** — auto-activate DRAFT base plans after creation
- **Empty result messages** — `reviews list` and `vitals overview` now show helpful messages when no data is available
- 1,262 tests

## v0.9.16

_March 2026_

- **Fix: `subscriptions create` missing productId** — `productId` and `offerId` are now correctly passed as query parameters when creating subscriptions and offers

## v0.9.15

_March 2026_

- **Fix: `--output` flag ignored** — table, yaml, markdown, and junit output formats now work correctly via `--output` flag and config
- **Fix: `recovery list` used POST instead of GET** — corrected HTTP method, added `--version-code` filter
- **Fix: `iap list/get` used deprecated API** — migrated to oneTimeProducts API (inappproducts endpoint deprecated, shutdown Aug 2027)
- **Fix: vitals errors/anomalies missing OAuth scope** — auth now requests `playdeveloperreporting` scope alongside `androidpublisher`
- **Fix: `data-safety get/update` used edits workflow** — data safety API calls no longer require edit insert/commit
- **Fix: missing query params** — added `productId` for subscriptions.create, `offerId` for createOffer, `regionsVersion` for update/updateOffer, `autoConvertMissingPrices`/`allowMissing` for inappproducts
- 1,262 tests (up from 1,255)

## v0.9.14

_March 2026_

- **Fix: subscriptions API paths** — removed incorrect `/monetization/` segment from all 17 subscription endpoint paths (list, get, create, update, delete, basePlans, offers)
- **Fix: convertRegionPrices path** — corrected from `/monetization/convertRegionPrices` to `/pricing:convertRegionPrices`
- Added troubleshooting docs for enabling the Play Developer Reporting API (required for vitals commands)

## v0.9.13

_March 2026_

- **`gpc install-skills`** — interactive wizard for installing agent skills (pick skills, target agents, review security, install)
- Updated Homebrew formula to v0.9.13 with standalone binaries for all 5 platforms
- Docs consistency pass — all version, endpoint, and test count references aligned

## v0.9.12

_March 2026_

- **Input validation** at core layer for package names, SKUs, version codes, language codes, and track names
- **Security hardening** — aligned sensitive key redaction (23 field patterns), error message truncation to prevent key leakage
- **1,255 tests** (up from 932) — added API coverage, credential security, redaction, error codes, help consistency, e2e tests
- Performance benchmarks: CLI cold start under 300ms, command latency sub-millisecond
- License compliance checker for all production dependencies
- New docs: tracks command page, interactive mode and dry-run guides
- Release workflow: pre-publish dry-run, npm provenance, post-publish verification
- `engines.node >= 20` declared on all packages

## v0.9.11

_March 2026_

- New documentation pages: agent skills, troubleshooting, FAQ, changelog
- Enhanced `gpc doctor` with additional environment checks
- CLI help text improvements across all commands

## v0.9.10

_March 2026_

- Improved error messages with actionable suggestions for common failures
- Polished help text and command descriptions
- Enhanced `gpc doctor` output with more diagnostic checks

## v0.9.9

_March 2026_

- Final pre-launch polish with full API coverage and CLI refinements
- Updated test suite to 932 tests across all packages
- Bug fixes and stability improvements

## v0.9.8

_March 2026_

- Published all 7 packages to npm under the `@gpc-cli` scope
- Added Homebrew tap: `brew install yasserstudio/tap/gpc`
- Standalone binary builds for macOS, Linux, and Windows (5 platform targets)
- Complete API coverage reaching ~187 endpoints

## v0.9.7

_March 2026_

- Launched VitePress documentation site at [yasserstudio.github.io/gpc](https://yasserstudio.github.io/gpc/)
- Security audit and hardening across all packages
- New command pages for recovery, data safety, and external transactions
- DX improvements and SDK polish

## v0.9.6

_March 2026_

- Plugin SDK with lifecycle hooks and custom command registration
- Plugin CI package for CI/CD integration helpers
- Auto-update checker with 24-hour cache
- Enhanced `--dry-run` for releases, upload, and publish commands
- Consolidated all documentation into VitePress (`apps/docs/`)

## v0.9.5

_March 2026_

- Security hardening and input validation across all packages
- Added 88 edge case tests (597 to 685 total)
- Reports, users, testers, and grants commands
- CSV import for tester management
- Bug fixes for auth token refresh

---

For the complete release history and migration guides, visit the [GitHub Releases](https://github.com/yasserstudio/gpc/releases) page.

---

## Road to 1.0

GPC is in the **0.9.x pre-release series**. The goal for 1.0 is a stable, polished tool that earns a permanent place in every Android team's CI pipeline.

What 1.0 means in practice:

- **`gpc quickstart`** — a single guided flow that takes a new user from zero to a working setup: detects config state, verifies credentials, runs doctor, shows next steps
- **`gpc doctor --fix`** — inline remediation for each failing check, instead of just diagnosing
- **Terminal UX polish** — spinners during multi-API waits, terminal-width-aware tables, number alignment
- **GitHub Actions marketplace action** — `uses: yasserstudio/gpc-action@v1` with no shell setup required
- **Stability soak** — 2+ weeks in production across real apps with no critical bugs
- **Public launch** — blog post, Android Weekly, community announcements

No ETAs. Shipping speaks louder.
