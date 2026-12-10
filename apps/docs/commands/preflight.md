---
outline: deep
---

<CommandHeader
  name="gpc preflight"
  description="Pre-submission compliance scanner — check your AAB against Google Play policies before uploading. Entirely offline, no API calls."
  usage="gpc preflight <file> [options]"
  :badges="['--json', '--fail-on', 'offline']"
/>

## Overview

`gpc preflight` scans your Android App Bundle (AAB) against Google Play Developer Program Policies before you upload. It catches issues that would cause rejection — wrong target SDK, missing declarations, restricted permissions, hardcoded secrets — all without calling any API.

::: tip Want the architecture and per-scanner detail?
See the [Preflight Deep-Dive](/guide/preflight-deep-dive) guide — how the 9 scanners work, real rejection examples, CI patterns, and tuning recipes. This page is the flag reference.
:::

**9 scanners** run in parallel:

| Scanner         | What it checks                                                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **manifest**    | targetSdk, debuggable, testOnly, cleartext traffic, missing `exported`, foreground service types, exported-without-permission, geofencing foreground service (April 2026 policy)                   |
| **permissions** | 18 restricted permissions, contacts broad-access check, Health Connect granular permissions (April 2026 policy)                                                                                    |
| **native-libs** | 64-bit compliance, **16KB page size alignment** (ELF LOAD segment check, enforced since Nov 2025)                                                                                                  |
| **metadata**    | Store listing character limits, missing title, screenshots, privacy policy URL                                                                                                                     |
| **secrets**     | Hardcoded API keys (AWS, Google, Stripe, private keys)                                                                                                                                             |
| **billing**     | Non-Play billing SDKs (Stripe, Braintree, PayPal)                                                                                                                                                  |
| **privacy**     | Tracking SDKs (Facebook, Adjust, AppsFlyer), Advertising ID, data collection                                                                                                                       |
| **policy**      | Families/COPPA, financial apps, health apps, UGC, overlay permissions, App content declaration advisory (foreground service), developer verification advisory, Google Play Billing Library version |
| **size**        | Download size warnings, large native libs, large assets, DEX code over Google Play's 10 MB optimization threshold                                                                                  |

::: tip Android 17 (API 37) -- Stable June 2026

Android 17 reaches stable in June 2026 with a major behavior change: **mandatory large-screen resizability**. Apps targeting API 37 will have `screenOrientation`, `resizeableActivity`, `minAspectRatio`, and `maxAspectRatio` manifest attributes ignored on displays wider than 600dp. There is no opt-out.

Google [announced on November 18, 2026](https://developer.android.com/blog/posts/google-play-adaptive-quality-standards) that new apps and updates must target API 37 from August 2027. When your AAB targets an API level below 37 (and at or above `targetSdkMinimum`), the manifest scanner adds an info finding, `targetSdk-api37-upcoming`, with that date. Test your app on large-screen devices before then: a second info finding, `large-screen-restrictions-ignored`, names each activity whose locked orientation, `resizeableActivity="false"` or aspect ratio limit large screens ignore (games are exempt). The same announcement brings adaptive quality requirements from April 2027 (Tier 3 on foldables, foldable screenshots); `gpc verify checklist` carries them, see [Adaptive quality in 2027](/guide/preflight-deep-dive#adaptive-quality-and-target-api-37).

Two sensitive-permission policies **are** already dated: broad contacts access and precise-location minimum scope become mandatory for apps targeting API 37+ on **January 27, 2027** (moved from October 28, 2026 in Google's October 29, 2026 policy update). Preflight flags both today (`contacts-permission-broad`, `location-minimal-scope`).
:::

## Commands

| Command                                           | Description                                      |
| ------------------------------------------------- | ------------------------------------------------ |
| [`preflight`](#gpc-preflight)                     | Run all scanners on an AAB file                  |
| [`preflight manifest`](#preflight-manifest)       | Manifest scanner only                            |
| [`preflight permissions`](#preflight-permissions) | Permissions scanner only                         |
| [`preflight metadata`](#preflight-metadata)       | Metadata/listing scanner only                    |
| [`preflight codescan`](#preflight-codescan)       | Source code scanners (secrets, billing, privacy) |
| [`preflight signing`](#preflight-signing)         | Signing key consistency check (requires auth)    |

## `gpc preflight`

Run all applicable scanners on an AAB file.

### Synopsis

```bash
gpc preflight <file.aab> [options]
```

### Options

| Option                 | Description                                                                | Default             |
| ---------------------- | -------------------------------------------------------------------------- | ------------------- |
| `--fail-on <severity>` | Fail if any finding meets severity: `critical`, `error`, `warning`, `info` | `error`             |
| `--scanners <names>`   | Comma-separated scanner names to run                                       | all                 |
| `--metadata <dir>`     | Path to metadata directory (Fastlane format)                               | —                   |
| `--source <dir>`       | Path to source directory for code scanning                                 | —                   |
| `--config <path>`      | Path to `.preflightrc.json`                                                | `.preflightrc.json` |
| `--json`               | Output as JSON                                                             | —                   |

### Examples

```bash
# Full scan
gpc preflight app.aab

# Full scan with metadata and source
gpc preflight app.aab --metadata fastlane/metadata/android --source app/src

# CI mode — fail on any error or critical finding
gpc preflight app.aab --fail-on error --json

# Only run manifest and permissions checks
gpc preflight app.aab --scanners manifest,permissions

# Use custom config
gpc preflight app.aab --config .preflight-strict.json
```

### Exit Codes

| Code | Meaning                                                        |
| ---- | -------------------------------------------------------------- |
| `0`  | All checks passed                                              |
| `1`  | Runtime error (file not found, invalid AAB)                    |
| `2`  | Usage error (invalid flags, unknown scanner name)              |
| `6`  | Threshold breached (findings at or above `--fail-on` severity) |

## `preflight manifest`

Run only the manifest scanner.

```bash
gpc preflight manifest app.aab
```

Checks: targetSdkVersion (and the August 2027 move to API 37), debuggable, testOnly, versionCode, cleartext traffic, missing `android:exported`, missing `foregroundServiceType`.

## `preflight permissions`

Run only the permissions scanner.

```bash
gpc preflight permissions app.aab
```

Checks 18 restricted permissions against Google Play policies and generates Data Safety reminders.

## `preflight metadata`

Scan a Fastlane-format metadata directory.

```bash
gpc preflight metadata fastlane/metadata/android
```

Checks: title/description character limits, missing title, screenshot count, privacy policy URL.

Expected directory structure:

```
metadata/android/
├── en-US/
│   ├── title.txt
│   ├── short_description.txt
│   ├── full_description.txt
│   ├── privacy_policy_url.txt
│   └── images/
│       └── phoneScreenshots/
│           ├── 1.png
│           └── 2.png
├── fr-FR/
│   └── ...
```

## `preflight codescan`

Run source code scanners (secrets, billing, privacy).

```bash
gpc preflight codescan app/src
```

Scans `.kt`, `.java`, `.ts`, `.js`, `.xml`, `.json`, `.gradle`, `.properties` files. Skips `node_modules/`, `build/`, `.git/`.

## `preflight signing`

Check signing key consistency across your two most recent bundle uploads. Unlike the offline scanners, this subcommand requires authentication.

```bash
gpc preflight signing
```

Compares the `certificateSha256Fingerprint` from `generatedApks` for the two latest version codes. Flags key changes that could indicate an unregistered key variant after [developer verification](/guide/developer-verification) enforcement.

Exit code `6` on mismatch, `0` on match or first release. JSON output with `--json`.

See the [Preflight Deep-Dive](/guide/preflight-deep-dive#signing-key-consistency-gpc-preflight-signing) for detailed output examples and architecture rationale.

## Google Play Billing Library version

Google Play stops accepting new apps and app updates built on an old Google Play Billing Library major version. Each version has two dates in [Google's deprecation FAQ](https://developer.android.com/google/play/billing/deprecation-faq): an **update deadline**, after which an app needs an extension granted in Play Console, and an **extension deadline**, after which there are no exceptions.

The policy scanner reads the Billing Library version from the AAB's merged manifest (the `com.google.android.play.billingclient.version` entry that the library adds, also through `billing-ktx`) and rates it on the date the scan runs:

| When the scan runs                               | Severity  |
| ------------------------------------------------ | --------- |
| After the extension deadline                     | `error`   |
| After the update deadline                        | `warning` |
| Within 12 months before the update deadline      | `info`    |
| Earlier, or a version newer than GPC knows about | none      |

| Major | Update deadline | Extension deadline |
| ----- | --------------- | ------------------ |
| 5     | 2024-08-31      | 2024-11-01         |
| 6     | 2025-08-31      | 2025-11-01         |
| 7     | 2026-08-31      | 2026-11-01         |
| 8     | 2027-08-31      | 2027-11-01         |
| 9     | 2028-08-31      | 2028-11-01         |

Deadlines are UTC calendar days, and the deadline day itself still counts as "not yet past". Versions older than 5 are an error. Because severity follows the calendar, the same AAB can move from info to warning to error without a GPC upgrade; every finding states the date that applies.

| Rule ID                           | Severity               | When                                                                                          |
| --------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| `billing-library-deprecated`      | error / warning / info | The app requests `com.android.vending.BILLING` and ships a version at or near its deadlines   |
| `billing-library-version-unknown` | info                   | The app requests `com.android.vending.BILLING` but the version entry is missing or unreadable |

Apps that don't request the billing permission get no Billing Library finding. The check needs an **AAB**: APK manifests are not decoded yet (see [Manifest parsing limitations](#manifest-parsing-limitations)).

Each finding links the migration guide for the version to move to. Google's [Android CLI](../guide/android-cli-interop.md) also ships a skill that automates the upgrade in your project: run `android skills add play-billing-library-version-upgrade`, then ask your agent to upgrade your Play Billing Library implementation. Rebuild the AAB and run `gpc preflight` again to confirm the new version.

An `error` here means Google Play rejects the upload, so the fix is to migrate, not to lower the rule. Between the two deadlines the finding is a `warning`. If you run with `failOn: "warning"` and Play Console granted your app an extension, lower the rule to `info` in `.preflightrc.json` until you migrate:

```json
{
  "failOn": "warning",
  "severityOverrides": {
    "billing-library-deprecated": "info"
  }
}
```

For a build that never goes to Google Play, add both rule IDs to `disabledRules` to turn the check off.

## Severity Levels

Findings are ranked by severity:

| Severity     | Meaning                                    | Example                                                      |
| ------------ | ------------------------------------------ | ------------------------------------------------------------ |
| **critical** | Will cause rejection                       | debuggable=true, missing 64-bit libs, hardcoded secrets      |
| **error**    | Likely causes rejection or extended review | QUERY_ALL_PACKAGES, missing exported, restricted permissions |
| **warning**  | May cause issues                           | cleartext traffic, large download size, tracking SDKs        |
| **info**     | Best practice                              | minSdk advisory, data safety reminders, size breakdown       |

## Configuration

Create a `.preflightrc.json` in your project root:

```json
{
  "failOn": "error",
  "targetSdkMinimum": 36,
  "maxDownloadSizeMb": 200,
  "allowedPermissions": ["android.permission.READ_SMS"],
  "disabledRules": ["cleartext-traffic"],
  "severityOverrides": {
    "billing-stripe-sdk": "info"
  }
}
```

| Field                | Type       | Description                                                |
| -------------------- | ---------- | ---------------------------------------------------------- |
| `failOn`             | `string`   | Severity threshold: `critical`, `error`, `warning`, `info` |
| `targetSdkMinimum`   | `number`   | Minimum required targetSdkVersion (default: 36)            |
| `maxDownloadSizeMb`  | `number`   | Download size warning threshold in MB (default: 200)       |
| `allowedPermissions` | `string[]` | Permissions to skip (e.g., approved via declaration form)  |
| `disabledRules`      | `string[]` | Rule IDs to suppress entirely                              |
| `severityOverrides`  | `object`   | Override severity for specific rule IDs                    |

## CI/CD Integration

### GitHub Actions

```yaml
- name: Preflight check
  run: gpc preflight app.aab --fail-on error --json > preflight.json

- name: Upload report
  if: always()
  uses: actions/upload-artifact@v4
  with:
    name: preflight-report
    path: preflight.json
```

### GitLab CI

```yaml
preflight:
  stage: test
  script:
    - gpc preflight app.aab --fail-on error --json
  artifacts:
    paths:
      - preflight.json
    when: always
```

## Notes

### Manifest parsing limitations

Manifest checks currently run on **AABs only**. An APK stores its manifest in Android's binary XML format, which the scanner does not decode yet, so scanning an APK reports "Manifest could not be fully parsed" and runs the non-manifest scanners. Scan the AAB you upload to Play for full coverage.

Some large or complex AABs also have manifests that cannot be fully decoded. When this happens, GPC does **not** crash — instead it:

1. Emits a **warning** finding: "Manifest could not be fully parsed"
2. **Skips** manifest-dependent scanners (manifest, permissions, policy, privacy)
3. **Runs** all other scanners normally (native-libs, size, secrets, billing)

You still get partial results. To run manifest checks, try the metadata scanner instead:

```bash
gpc preflight --metadata fastlane/metadata/android
```
