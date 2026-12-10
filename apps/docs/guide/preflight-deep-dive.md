---
outline: deep
---

# Preflight Deep-Dive

A Google Play rejection costs a week. `gpc preflight` is the offline scanner that catches the issues Google's review queue would catch — before you hit submit.

The [command reference](/commands/preflight) covers flags and options. This guide covers **why it exists, how it works, what each scanner catches, and how to tune it** for your project.

::: tip TL;DR
`gpc preflight app.aab` reads the [AAB](/glossary/aab), parses the manifest, walks native libs, and runs 9 scanners in parallel. No API calls. Takes 1–3 seconds on a typical app. Returns findings grouped by severity. CI breaks the build on `error`+ by default.
:::

## Why preflight exists

Every Android team has learned the same lesson the hard way: Google's review process is a black box with slow feedback. A rejection means:

- **~5 business days** of lost shipping time (review queue + your fix + re-review)
- **Blocked releases** for the entire app — you can't ship urgent fixes until the rejected build is sorted
- **Compounding cost** when the issue is something trivial (a forgotten `android:exported`, a `targetSdkVersion` one version below the floor)

Almost every rejection reason is **statically detectable** from the AAB. Google does the detection during review. Nothing prevents you from running the same checks locally, except that nobody ships a tool for it.

GPC does. `gpc preflight` runs the same class of static checks Google applies, entirely offline, in your CI pipeline, before the upload.

## How it works

```
gpc preflight app.aab
    │
    ├── AAB Reader (yauzl)
    │   ├── base/manifest/AndroidManifest.xml  → manifest-parser
    │   ├── base/lib/**/*.so                   → ELF parser
    │   └── base/**/*.dex                      → size metrics
    │
    └── Orchestrator (parallel fan-out)
        ├── manifest scanner     → targetSdk, debuggable, exported, ...
        ├── permissions scanner  → 18 restricted permissions
        ├── native-libs scanner  → 64-bit + 16KB alignment
        ├── metadata scanner     → listing character limits (if --metadata)
        ├── secrets scanner      → hardcoded API keys (if --source)
        ├── billing scanner      → non-Play billing SDKs
        ├── privacy scanner      → tracking SDKs, Advertising ID
        ├── policy scanner       → Families, UGC, finance, health
        └── size scanner         → download size, asset budgets
```

Three properties worth calling out:

**Offline.** No network calls. No credentials required. Run it in an air-gapped CI runner. Run it on your laptop on a plane. The scanner rules ship in the binary.

**Parallel.** All scanners fan out concurrently. The critical path is AAB extraction + manifest parsing; scanners add microseconds.

**Graceful degradation.** If the manifest can't be fully parsed (some obfuscators or large apps produce manifests the binary-XML decoder stumbles on), GPC emits a warning and **skips only the manifest-dependent scanners**. Native-libs, secrets, billing, and size still run. You get partial results instead of a crash.

## The 9 scanners

Each scanner owns a category of Play policy. Rules inside a scanner are independent — disabling one doesn't affect the others.

### 1. Manifest

Flags the `AndroidManifest.xml` configurations that cause the fastest rejections in review:

- `android:debuggable="true"` — **critical**. Automatic rejection.
- `android:testOnly="true"` — **critical**. Automatic rejection.
- `targetSdkVersion` below the floor — **error**. Floor moves annually; GPC defaults to 36 (Android 16, required Aug 31 2026), configurable via `targetSdkMinimum`.
- Missing `android:exported` on components with intent filters (Android 12+) — **error**. Install fails on target SDK ≥ 31.
- No `foregroundServiceType` on any service while the app requests `FOREGROUND_SERVICE` (Android 14+) — **warning**, reported once. Only services that call `startForeground()` need a type, and the manifest cannot show which ones do, so library services (Firebase, WorkManager) without a type are not flagged on their own.
- `android:usesCleartextTraffic="true"` without a network security config — **warning**.
- Components exported without a permission guard — **warning**.
- `QUERY_ALL_PACKAGES` permission — **error**. Requires declared justification; rarely approved.
- Geofencing foreground service (April 15, 2026 policy) — **warning**. Flags services with `foregroundServiceType="location"` combined with `ACCESS_BACKGROUND_LOCATION`. Google removed geofencing as an approved foreground service use case. Suppress via `.preflightrc.json` if your app uses legitimate background location tracking.

::: info Android 17 (API 37) -- Heads Up
Android 17 reaches stable in June 2026. Apps targeting API 37 will have `screenOrientation`, `resizeableActivity`, `minAspectRatio`, and `maxAspectRatio` ignored on displays wider than 600dp (no opt-out). Background audio will require `MediaSessionService` (Media3 1.10+). A new `ACCESS_LOCAL_NETWORK` permission is required for mDNS, raw sockets, and device discovery.

Two sensitive-permission policies become mandatory for apps targeting API 37+ on **January 27, 2027**: broad contacts access needs a Play Console declaration (otherwise use the Android Contact Picker), and one-time precise location must use the location button, with a Play Console declaration for `ACCESS_FINE_LOCATION`. Preflight already flags both (`contacts-permission-broad`, `location-minimal-scope`). Google has since set the API 37 deadline: new apps and updates must target it from August 2027, and preflight notes it (`targetSdk-api37-upcoming`, see [Adaptive quality and target API 37](#adaptive-quality-and-target-api-37)). Activities whose orientation or resizability limits large screens ignore are flagged too (`large-screen-restrictions-ignored`).
:::

### 2. Permissions

18 restricted permissions that require Play Console declaration or restricted-use approval:

`READ_SMS`, `SEND_SMS`, `RECEIVE_SMS`, `READ_CALL_LOG`, `WRITE_CALL_LOG`, `PROCESS_OUTGOING_CALLS`, `ACCESS_BACKGROUND_LOCATION`, `MANAGE_EXTERNAL_STORAGE`, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO`, `REQUEST_INSTALL_PACKAGES`, `SYSTEM_ALERT_WINDOW`, `USE_FULL_SCREEN_INTENT`, `BIND_ACCESSIBILITY_SERVICE`, `PACKAGE_USAGE_STATS`, `BIND_DEVICE_ADMIN`, `BIND_NOTIFICATION_LISTENER_SERVICE`.

From **January 27, 2027** (announced July 15, 2026), account verification via phone call is no longer an accepted use case for the Call Log permissions, so the `READ_CALL_LOG` finding points you to the Digital Credentials API for phone-number verification (or the SMS Retriever API for one-time codes) instead.

**Sensitive-permissions policy rules** (announced April 15, 2026, updated October 29, 2026; mandatory for apps targeting Android 17 / API 37+ on January 27, 2027):

- **Contacts broad access** — **warning**. Flags `READ_CONTACTS` / `WRITE_CONTACTS`. Google requires the Android Contact Picker (`Intent.ACTION_PICK_CONTACTS`) instead of broad contacts access unless it is core to your app and declared in Play Console.
- **Location minimum scope** — **info**, **warning** on targetSdk 37+. Flags `ACCESS_FINE_LOCATION`. The Android location button is required for one-time precise location, and `ACCESS_FINE_LOCATION` needs a Play Console declaration.
- **Health Connect granular permissions** — **warning** on targetSdk 36+, **info** otherwise. Flags `READ_ALL_HEALTH_DATA`. Android 16 requires individual Health Connect data type permissions.

Declared permissions you've already approved in Play Console? Add them to `allowedPermissions` in `.preflightrc.json` and the scanner will skip them for that project.

### 3. Native libraries

Two real-world rejection classes that bite Android teams regularly:

- **64-bit compliance** (required since Aug 2019). The scanner walks `lib/**/*.so` and flags any 32-bit-only ABI lineup.
- **16KB page size alignment** (enforced by Google Play since Nov 2025). The scanner parses ELF LOAD segments and verifies alignment is a multiple of 16KB. This catches apps built against older NDK tools that still emit 4KB-aligned binaries.

A surprising number of apps pass the "modern build tooling" sniff test and still fail here because of a transitive native dependency. The scanner names the offending `.so`.

### 4. Metadata (listings)

Runs when `--metadata <dir>` points at a Fastlane-format metadata directory. Catches:

- Title > 30 characters — **error** (listing will reject)
- Short description > 80 characters — **error**
- Full description > 4000 characters — **error**
- Missing title, short description, or full description — **error**
- Screenshot count below minimum — **warning**
- Missing `privacy_policy_url.txt` — **error** (required for many app categories)

### 5. Secrets (code scan)

Runs when `--source <dir>` points at a source tree. Regex-based scan for **hardcoded secrets** across `.kt`, `.java`, `.ts`, `.js`, `.xml`, `.json`, `.gradle`, `.properties`:

- AWS access key IDs (`AKIA...`)
- AWS secret access keys
- Google API keys (`AIza...`)
- Stripe secret keys (`sk_live_...`)
- Private RSA/EC keys (`-----BEGIN ... PRIVATE KEY-----`)
- Generic high-entropy strings adjacent to suspicious identifiers (`apiKey`, `secret`, `password`, `token`)

Not a replacement for a dedicated SAST tool, but catches the most common self-inflicted wounds before they ship.

### 6. Billing

Detects **non-Play billing SDKs** embedded in the AAB. Google Play policy requires in-app digital-goods purchases flow through Play Billing. The scanner flags Stripe, Braintree, PayPal, Square, and Razorpay when they appear in code or `build.gradle` dependency blocks.

This rule has false positives — some apps legitimately use non-Play billing for physical goods or services outside Play's scope. Use `severityOverrides` to demote it to `info` if that's your case.

### 7. Privacy

Flags **tracking SDKs and data collection** that trigger additional Data Safety declarations:

- Facebook SDK, AppsFlyer, Adjust, Branch, Singular, Kochava
- `AD_ID` permission usage without a Data Safety entry
- Google Advertising ID direct read

Most findings here are `warning`/`info` — they're reminders to update your Data Safety form, not rejection reasons.

### 8. Policy

Umbrella for the Play policies that apply to specific app categories:

- **Families / COPPA**: apps declaring kids-under-13 audiences get stricter Data Safety requirements
- **Financial apps**: flagged package names (containing `finance`, `bank`, `loan`, `crypto`) prompt for SAFE form
- **Health apps**: flagged for medical device disclosure
- **UGC**: content-moderation reminder
- **Overlay permissions**: `SYSTEM_ALERT_WINDOW` triggers UGC-adjacent rules
- **App content declaration** (`policy-app-content-declaration`) — **info**. Fires when the AAB requests any `FOREGROUND_SERVICE*` permission, as a reminder that Play Console requires a completed "Foreground service permissions" declaration under App content. This is distinct from the manifest scanner's `foreground-service-type-missing` rule: that one checks the `android:foregroundServiceType` attribute in your manifest, which you can get entirely right and still be blocked by the missing Console declaration. Because the declaration lives in the Console and cannot be read from the AAB, the rule can only advise. If it is incomplete, the Play API rejects the upload with a 403 that reads like a credentials error; GPC surfaces that as `API_DECLARATION_REQUIRED`.
- **Local network declaration** (`policy-local-network-declaration`), **info**. Fires when an app targeting Android 17 (API 37) or higher requests `ACCESS_LOCAL_NETWORK`. Under Google Play policy announced October 29, 2026 and effective August 25, 2027, these apps must submit a Play Console declaration for the permission, which is allowed only for core functionality that device pickers cannot provide. Apps targeting API 36 or lower keep local network access through `INTERNET` and get no finding. The declaration lives in Play Console, so the rule can only advise. See [Google's policy](https://support.google.com/googleplay/android-developer/answer/16935362#local_network_permission).
- **Manage contacts declaration** (`policy-manage-contacts-declaration`), **info**. Fires when an app requests `MANAGE_CONTACTS`, the special app access permission for full contact management that arrives in Android 17 QPR2. Under Google Play policy announced October 29, 2026 and effective August 25, 2027, the permission is allowed only for core functionality that the system contact pickers and contact intents cannot provide, and needs a Play Console declaration. Google names no target SDK condition, so the rule fires for any target. See [Google's policy](https://support.google.com/googleplay/android-developer/answer/16935362).
- **Google Play Billing Library version** (`billing-library-deprecated`, `billing-library-version-unknown`). When the AAB requests `com.android.vending.BILLING`, preflight reads the Billing Library version from the manifest and rates it against Google's deprecation deadlines on the day of the scan. Past a version's extension deadline this is an `error`, because Google Play rejects the upload. See [Google Play Billing Library version](/commands/preflight#google-play-billing-library-version).

Apart from the Billing Library error, these are **reminders**, not automatic rejections. But missing declarations in review delays your release.

### 9. Size

Estimates what one device downloads and flags:

- Estimated download above `maxDownloadSizeMb` (default 200 MB, the size at which Google Play shows users on mobile data a large-download dialog) — **warning**
- Native libraries over 50 MB compressed for one device — **warning**
- Assets over 30 MB compressed — **info**, pointing to Play Asset Delivery
- More than 10 MB of DEX code (`size-dex-optimization`): **warning** when the bundle has no R8 mapping file, otherwise **info**. See below.

For an AAB the estimate follows how Play serves the bundle: a device gets split APKs for its own ABI, so only the largest ABI's native libraries are counted. `BUNDLE-METADATA/` (debug symbols, R8 mapping) and the bundle signature are never shipped and are left out, as are feature modules and asset packs delivered `on-demand` or `fast-follow`. Every screen density and language is still counted, so the figure errs high. A multi-ABI Flutter or React Native bundle is often three to four times larger on disk than its Play Store download. An APK is downloaded whole, so for an APK every file counts. For an exact per-device figure, run `bundletool get-size total` on the bundle.

**DEX code optimization (`size-dex-optimization`).** From February 15, 2027, Google Play requires apps with more than 10 MB of DEX code (games: more than 50 MB) to reach at least 25% coverage across optimization, shrinking, and obfuscation ([Product Requirements](https://support.google.com/googleplay/android-developer/answer/18852573)). Apps that miss it may face reduced visibility, update limits, or paused new installs. Google does not say how it measures DEX size, so the rule sums the uncompressed `.dex` files in every module (`<module>/dex/*.dex`, or root `classes*.dex` in an APK) and reads "MB" as decimal megabytes, both of which err high. Two things cannot be checked offline: the coverage percentages, which Play Console shows per uploaded bundle in the app bundle explorer, and whether the app is a game, which comes from its Play Console category. Between 10 and 50 MB the finding notes the games threshold. An AAB without `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map` was very likely built without R8 or ProGuard and may miss the obfuscation target, so that case is a **warning**; with the mapping file present it is **info**. An APK carries no bundle metadata, so for an APK the finding is always **info**. The default `failOn: error` never fails on either.

Not a rejection scanner. Google Play accepts a base module of up to 500 MB compressed and 4 GB across install-time modules ([Play Console Help](https://support.google.com/googleplay/android-developer/answer/9859372)), but a large download hurts install conversion. Treat this as a product-quality signal.

## Severity model

| Severity     | Rejection risk                             | What to do                                                                    |
| ------------ | ------------------------------------------ | ----------------------------------------------------------------------------- |
| **critical** | Automatic rejection in review              | Fix before merging. Zero exceptions.                                          |
| **error**    | Likely rejection or extended review delay  | Fix or explicitly `severityOverride` after Play Console declaration approval. |
| **warning**  | May surface issues in review or at install | Review case-by-case. Often needs a Data Safety update, not a code fix.        |
| **info**     | Best-practice advisory                     | No action required. Reminders only.                                           |

CI default: fail on `error`+. The rationale: `warning` is too noisy for a hard gate (tracking SDKs + `cleartextTraffic` are ~normal for most apps), and `critical` alone is too permissive (you want to stop `QUERY_ALL_PACKAGES` before it ships).

## Tuning `.preflightrc.json`

Commit a `.preflightrc.json` to your repo root for project-specific tuning. This example tightens the download threshold below the 200 MB default:

```json
{
  "failOn": "error",
  "targetSdkMinimum": 36,
  "maxDownloadSizeMb": 150,
  "allowedPermissions": [
    "android.permission.READ_SMS",
    "android.permission.ACCESS_BACKGROUND_LOCATION"
  ],
  "disabledRules": ["privacy-advertising-id-read"],
  "severityOverrides": {
    "billing-stripe-sdk": "info",
    "policy-finance-app-signal": "info"
  }
}
```

Common patterns:

**Approved restricted permissions.** After your Play Console declaration is approved, add the permission to `allowedPermissions`. The scanner stops flagging it but still runs every other rule.

**Legitimate non-Play billing.** If your app is a physical-goods marketplace, Stripe is fine. `severityOverrides.billing-stripe-sdk: "info"` silences the finding without disabling the scanner.

**Legacy `cleartextTraffic`.** Old apps migrating to HTTPS can temporarily `disabledRules: ["manifest-cleartext-traffic"]` while rolling out network security config per-domain.

**Stricter SDK floor.** GPC's default `targetSdkMinimum` is 36 (Android 16, required for new apps and updates on August 31, 2026). Teams can raise it further as they adopt newer targets and catch any dependency that drops below — override upward, not downward.

## CI patterns

### GitHub Actions: block the PR

```yaml
- name: Preflight
  run: |
    gpc preflight app.aab --fail-on error --json > preflight.json

- name: Upload report
  if: always()
  uses: actions/upload-artifact@v4
  with:
    name: preflight-report
    path: preflight.json
```

The `if: always()` ensures the report uploads even when the scanner fails the build. Reviewers can click the artifact without re-running.

### Post findings as PR comments

```yaml
- name: Comment findings
  if: failure()
  uses: actions/github-script@v7
  with:
    script: |
      const report = require('./preflight.json');
      const errors = report.findings.filter(f => ['critical', 'error'].includes(f.severity));
      const body = errors.map(f =>
        `**${f.severity}** · ${f.ruleId}\n> ${f.message}`
      ).join('\n\n');
      github.rest.issues.createComment({
        ...context.repo,
        issue_number: context.issue.number,
        body: body || 'Preflight passed.'
      });
```

### Two-tier gate: strict on main, lenient on PRs

```yaml
- name: Preflight (strict on main)
  if: github.ref == 'refs/heads/main'
  run: gpc preflight app.aab --fail-on warning

- name: Preflight (lenient on PRs)
  if: github.ref != 'refs/heads/main'
  run: gpc preflight app.aab --fail-on error
```

### Fastlane lane

```ruby
lane :preflight do
  sh("gpc preflight app.aab --fail-on error --json > preflight.json")
rescue
  UI.user_error!("Preflight failed. See preflight.json.")
end

before_all do
  preflight
end
```

## Play quality requirements landing in 2027

Google announced two further requirements on August 26, 2026. Both appear as dated items in `gpc verify checklist`. The DEX part of the first has a preflight rule (`size-dex-optimization`, see [Size](#_9-size)); the memory thresholds and Zero-Tap Sign-In cannot be checked from the bundle.

- **Memory quality thresholds (February 15, 2027).** Apps and games must keep memory usage (anonymous RSS plus swap) and bitmap memory below the P90 thresholds on phones and tablets. Apps with more than 10 MB of DEX code (games: more than 50 MB) must reach at least 25% coverage across optimization, shrinking, and obfuscation using R8 or another shrinker. Apps that miss them may face reduced visibility, update limits, or paused new installs. Play Console now exposes dynamic memory metrics in Android vitals, an "out of memory" crash filter, and DEX optimization insights per uploaded bundle.
- **Zero-Tap Sign-In (April 2027).** Apps that support user sign-in must restore the signed-in state when a user moves to a new Android device, using the [Android Restore Credentials API](https://developer.android.com/identity/sign-in/restore-credentials). From April 2027, Google Play requires this to maintain full publishing capabilities and optimal Play Store visibility. Games are currently exempt.

Source: [App quality, memory optimization, and secure onboarding](https://android-developers.googleblog.com/2026/08/app-quality-memory-optimization-secure-onboarding.html) on the Android Developers Blog.

## Adaptive quality and target API 37

Google announced on November 18, 2026 that Play will hold apps to the [adaptive app quality guidelines](https://developer.android.com/docs/quality-guidelines/adaptive-app-quality), starting with foldables. Two items in `gpc verify checklist` carry the dates, and two preflight rules cover the target API:

- **Tier 3 on foldables (April 2027).** Apps must meet at least [Tier 3, Adaptive ready](https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-3): run full screen on all form factors and support basic external input. Apps that miss it can no longer publish or update and may have reduced visibility. Games must meet Tier 3 for large screens and foldables from August 2027.
- **Foldable screenshots (April 2027).** New apps and updates need 3 foldable screenshots in addition to the 2 phone screenshots. Games need at least 3 foldable screenshots plus 1 phone screenshot, in the game's primary orientation. The Play Developer API has no foldable image type yet, so GPC cannot upload or check them; add them in Play Console.
- **Target API 37 (August 2027).** New apps and updates must target API level 37 (Android 17), which ignores orientation and resizability restrictions on large screens with no opt-out. Preflight reports `targetSdk-api37-upcoming` (info) when your AAB targets an API level below 37.
- **Restrictions large screens ignore.** On displays 600dp and wider (tablets, unfolded foldables), Android 16 and later ignore an activity's locked `screenOrientation` (portrait or landscape variants), `resizeableActivity="false"` (on the activity or on `<application>`), `minAspectRatio` and `maxAspectRatio`. Apps targeting API 36 can still opt out with `PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY`; at API 37 that opt-out has no effect. Preflight reports `large-screen-restrictions-ignored` (info), naming each affected activity and what it sets, including activities that come from libraries. Games (`android:appCategory="game"`) are exempt and get no finding. Source: [Orientation, resizability, and aspect ratio restrictions ignored](https://developer.android.com/about/versions/17/changes/ff-restrictions-ignored).

Preflight cannot judge Tier 3 itself: whether an app fills the screen or letterboxes is runtime behavior, and the restriction rule only shows where to look. Test on a foldable and a tablet emulator.

Sources: [New adaptive quality standards on Google Play](https://developer.android.com/blog/posts/google-play-adaptive-quality-standards) and [game quality on foldables and large screens](https://developer.android.com/blog/posts/elevating-game-quality-foldables-large-screens-google-play) on the Android Developers Blog.

## What preflight cannot catch

Being honest about the tool's limits matters more than marketing. Preflight is **static analysis of the AAB**. It cannot catch:

- **Runtime policy violations.** If your app crashes on launch, shows unauthorized ads, or collects data it shouldn't at runtime, preflight won't see it.
- **Content policy.** Hate speech, misleading claims, impersonation. These are human-review categories.
- **Functional quality.** App doesn't work on half the devices, has broken core flows. Use the internal test track and real testers.
- **Store listing copy quality.** Metadata length checks pass even if the description is spam.
- **Obfuscated billing bypasses.** A determined developer using a non-Play billing SDK loaded dynamically will slip past the scanner.
- **Policy changes between scan and review.** Google's policies evolve. A clean scan today doesn't guarantee a clean review 6 months later.

Run preflight on every release. Keep internal testing and beta tracks. Read the monthly Google Play policy updates. Preflight reduces rejection risk significantly; it does not eliminate it.

## Signing key consistency (`gpc preflight signing`)

Unlike the 9 offline scanners above, `gpc preflight signing` is an **online check** that requires authentication. It compares the signing certificate fingerprint across your two most recent bundle uploads to detect unintentional key changes.

This is important for [developer verification](/guide/developer-verification): enforcement began September 30, 2026 in four countries and rolls out globally from January 2027, and an unregistered signing key blocks installation on certified Android devices where it applies.

### How it works

1. Creates an edit via the Play Developer API
2. Lists all bundles, sorted by version code
3. Fetches `generatedApks` for the two most recent versions
4. Extracts `certificateSha256Fingerprint` from each
5. Compares fingerprints and reports match/mismatch

### Usage

```bash
gpc preflight signing
```

Consistent signing key:

```
Signing Key Consistency

  ✓ Consistent: v85 → v86
  Fingerprint: AB:CD:12:34:...
```

Key change detected:

```
Signing Key Consistency

  ✗ Signing key changed between v85 and v86
  Previous: AB:CD:12:34:...
  Current:  EF:56:78:90:...

  ⚠ If intentional, register the new key in Play Console by March 1, 2027.
```

First release (nothing to compare):

```
Signing Key Consistency

  ℹ First release (v86): AB:CD:12:34:...
  Nothing to compare against yet.
```

### JSON output

```bash
gpc preflight signing --json
```

```json
{
  "currentVersionCode": 86,
  "currentFingerprint": "AB:CD:12:34:...",
  "previousVersionCode": 85,
  "previousFingerprint": "AB:CD:12:34:...",
  "consistent": true,
  "firstRelease": false
}
```

### Exit codes

Exits `6` (threshold breach) on mismatch, `0` on match or first release. Consistent with all other preflight exit codes.

### Why this isn't a scanner

The 9 offline scanners are fast, deterministic, and credential-free. Signing consistency requires API calls and authentication. Mixing online checks into the offline pipeline would break the core value proposition (run anywhere, no credentials). Instead, `gpc preflight signing` is a CLI subcommand that uses the same exit code semantics.

## Related

- [`gpc preflight` command reference](/commands/preflight) -- flags, subcommands, exit codes
- [CI/CD integration guide](/ci-cd/) -- platform-specific recipes
- [Developer Verification guide](/guide/developer-verification) -- verification requirements, timeline, and GPC support
- [`gpc doctor --verify`](/commands/utility#signing-key-verification) -- compare local keystore against Play signing cert
- [`gpc verify checklist`](/commands/verify) -- full verification readiness walkthrough
