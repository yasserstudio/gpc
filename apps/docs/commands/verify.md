---
outline: deep
---

<CommandHeader
  name="gpc verify"
  description="Android developer verification status, signing key audit, and readiness checklist."
  usage="gpc verify [options]"
  :badges="['--json', '--open']"
/>

## Overview

Google is rolling out mandatory [developer verification](https://developer.android.com/developer-verification) for all Android apps on certified devices. Enforcement began September 30, 2026 in Brazil, Indonesia, Singapore, and Thailand. The global rollout starts in January 2027 and expands over several months; Google asks every developer to verify and register their apps by March 1, 2027.

`gpc verify` shows your verification status with account-aware app info, signing key enrollment, and contextual action items. `gpc verify checklist` walks through every readiness step.

See the full [Developer Verification guide](/guide/developer-verification) for details on what's changing and what you need to do.

## Synopsis

```bash
gpc verify [options]
gpc verify checklist [options]
```

## Options

| Flag     | Type   | Description                                        |
| -------- | ------ | -------------------------------------------------- |
| `--open` | `flag` | Open the verification page in your default browser |
| `--json` | `flag` | Output as JSON                                     |

## Subcommands

### `gpc verify checklist`

Interactive readiness walkthrough. Auto-detects account access, bundle uploads, and Play App Signing enrollment. Prompts for manual steps (identity verification, auto-registration review, additional keys).

The checklist also carries dated policy items you cannot auto-detect: the verification enforcement timeline (September 30, 2026 in four countries, global from January 2027, apps registered by March 1, 2027), the July 15, 2026 app registration mandate, the February 1, 2027 [trader status declaration](/guide/faq#do-i-need-to-declare-trader-status-by-february-1-2027), the February 15, 2027 [memory quality requirements](/guide/preflight-deep-dive#play-quality-requirements-landing-in-2027), the April 2027 Zero-Tap Sign-In requirement (Android Restore Credentials API, games currently exempt), and the April 2027 [adaptive quality requirements](/guide/preflight-deep-dive#adaptive-quality-and-target-api-37) (Tier 3 on foldables, 3 foldable screenshots; games on large screens and target API 37 from August 2027).

In non-interactive mode (CI, piped output, `--no-interactive`), all items are shown without prompts and a markdown report is printed.

## Examples

Show verification status with app info:

```bash
gpc verify
```

```
Android Developer Verification

  Status:   Enforced since September 30, 2026 (BR/ID/SG/TH). Global rollout from January 2027: register every app by March 1, 2027 (87 days).
  Account:  ci@project.iam.gserviceaccount.com
  App:      com.example.app
  Bundles:  12 (latest: v86)
  Signing:  Play App Signing enrolled

  Action items:
  - Run full readiness walkthrough → gpc verify checklist

  Resources:
  → https://developer.android.com/developer-verification
  → https://developer.android.com/developer-verification/guides/google-play-console
  → https://developer.android.com/developer-verification/faq
```

Run the readiness checklist:

```bash
gpc verify checklist
```

```
Developer Verification Checklist
  Answer Y/N for items we cannot auto-detect.

Have you completed identity verification in Play Console? [y/N]: y
Have you reviewed the enforcement timeline (Brazil, Indonesia, Singapore, Thailand since September 30, 2026; global from January 2027, apps registered by March 1, 2027)? [y/N]: y
Have you reviewed your auto-registration results in Play Console? [y/N]: y
Is every app on your account registered in Play Console? [y/N]: n
Have you declared your trader status in Play Console (required by February 1, 2027)? [y/N]: y
Have you reviewed the February 15, 2027 memory and DEX optimization quality requirements? [y/N]: n
Does your sign-in flow implement the Android Restore Credentials API (Zero-Tap Sign-In)? [y/N]: n
Does your app meet adaptive quality Tier 3 on foldables (required from April 2027; games on large screens from August 2027)? [y/N]: y
Are 3 foldable screenshots ready for your store listing (required from April 2027)? [y/N]: n
Have you registered all additional signing keys used outside Play? [y/N]: n

Verification Readiness: 8/14

  ✓ Play Console account active
  ✓ Identity verification complete
  ✓ Verification enforcement timeline reviewed
  ✓ Auto-registration results reviewed
  ✗ All Play apps registered in Play Console
  ✓ Trader status declared in Play Console
  ✗ Memory quality requirements reviewed
  ✗ Zero-Tap Sign-In (Restore Credentials API) implemented
  ✓ Adaptive quality (Tier 3) met on foldables
  ✗ Foldable screenshots ready for the store listing
  ✓ App accessible via API
  ✗ At least one bundle uploaded
  ✓ Play App Signing enrolled
  ✗ Additional signing keys registered
```

Each item shows one of three states. `✓` means done, `✗` means action needed, and `?` means GPC cannot detect it and you did not answer for it. Manual items only ever become `✓` or `✗` when you answer their prompt, so with `--no-interactive`, `--json`, or in CI they stay at `?`.

Open the verification page in your browser:

```bash
gpc verify --open
```

Get verification info as JSON:

```bash
gpc verify --json
```

```json
{
  "enforcement": {
    "date": "2026-09-30",
    "daysRemaining": 158,
    "regions": ["Brazil", "Indonesia", "Singapore", "Thailand"],
    "active": false
  },
  "account": "ci@project.iam.gserviceaccount.com",
  "app": {
    "packageName": "com.example.app",
    "accessible": true,
    "bundleCount": 12,
    "latestVersionCode": 86,
    "playAppSigningEnrolled": true
  },
  "actionItems": [
    {
      "priority": "low",
      "title": "Run full readiness walkthrough",
      "command": "gpc verify checklist"
    }
  ],
  "resources": { "...": "..." }
}
```

## Related

- [Developer Verification guide](/guide/developer-verification) — full explanation of the program, timeline, and requirements
- [`gpc doctor --verify`](/commands/utility#gpc-doctor) — signing key fingerprint comparison
- [`gpc preflight signing`](/commands/preflight#preflight-signing) — signing key consistency check across releases
