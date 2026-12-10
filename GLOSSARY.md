# GPC

GPC is a command-line tool for publishing and operating Android apps on Google Play through Google's public APIs, plus offline checks that run before an upload.

## Preflight

**Preflight**:
An offline check of an app bundle (and optionally its source and store metadata) against Google Play rules, run before anything is uploaded.
_Avoid_: lint, validation (validation is Google's server-side check during an upload)

**Finding**:
One problem or advisory reported by preflight, with a rule ID and a severity.
_Avoid_: issue, violation, error (error is one severity)

## Billing

**Billing Library**:
Google's Android library that apps use to sell in-app products and subscriptions through Google Play. Public text names it "Google Play Billing Library" on first mention; "PBL" is internal shorthand only.
_Avoid_: PBL (in public text), billing SDK, billing client

**Billing Library version**:
The version of the Billing Library an app bundle ships, as recorded in its merged manifest.
_Avoid_: billing version, PBL level

**Update deadline**:
The date after which Google Play rejects new apps and app updates built on a given Billing Library major version, unless the developer has been granted an extension.
_Avoid_: deprecation date, end of life

**Extension deadline**:
The later date, requested per app through a form in Play Console, until which an app may keep shipping updates on an unsupported Billing Library version. After it, the version is unsupported with no exceptions.
_Avoid_: grace period

**Plan transition**:
Google moving one subscription purchase from its current base plan to the base plan's transition target at a renewal, keeping the same purchase token. A purchase can transition once in its lifetime. Scheduled by the developer, or created when a subscriber accepts a retention offer.
_Avoid_: plan change, upgrade, migration

**Transition target**:
The base plan a plan transition moves subscribers to, set on the source base plan as `transitionTargetConfig`. It must be auto-renewing with the same billing period and cover at least the source's regions. Changing it affects new purchases only.
_Avoid_: fallback plan, target plan

**Tentative transition** / **Definite transition**:
The two modes of a scheduled plan transition. A tentative one can be cancelled (for example after the subscriber re-verifies) until Play creates the renewal order; a definite one can never be cancelled.
_Avoid_: soft/hard transition
