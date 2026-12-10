---
outline: deep
---

<CommandHeader
  name="gpc purchases"
  description="Manage purchases, subscription purchases, voided purchases, and order refunds."
  usage="gpc purchases <subcommand> [options]"
  :badges="['--json']"
/>

## Commands

| Command                                                                                 | Description                                         |
| --------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [`purchases get`](#purchases-get)                                                       | Get a product purchase                              |
| [`purchases acknowledge`](#purchases-acknowledge)                                       | Acknowledge a product purchase                      |
| [`purchases consume`](#purchases-consume)                                               | Consume a consumable purchase                       |
| [`purchases subscription get`](#purchases-subscription-get)                             | Get a subscription purchase (v2 API)                |
| [`purchases subscription cancel`](#purchases-subscription-cancel)                       | Cancel a subscription (v1 API, deprecated)          |
| [`purchases subscription defer`](#purchases-subscription-defer)                         | Defer a subscription expiry (v1 API, deprecated)    |
| [`purchases subscription revoke`](#purchases-subscription-revoke)                       | Revoke a subscription (v2 API)                      |
| [`purchases subscription target-offer`](#purchases-subscription-target-offer)           | Target a per-user retention offer at one subscriber |
| [`purchases subscription untarget-offer`](#purchases-subscription-untarget-offer)       | Remove a per-user retention offer targeting         |
| [`purchases subscription cancel-transition`](#purchases-subscription-cancel-transition) | Cancel a pending plan change (experimental)         |
| [`purchases product get-v2`](#purchases-product-get-v2)                                 | Get product purchase (v2 — multi-offer OTPs)        |
| [`purchases subscription cancel-v2`](#purchases-subscription-cancel-v2)                 | Cancel a subscription (v2 — cancellation types)     |
| [`purchases subscription defer-v2`](#purchases-subscription-defer-v2)                   | Defer subscription renewal (v2 — add-ons)           |
| [`purchases voided`](#purchases-voided)                                                 | List voided purchases                               |
| [`purchases orders get`](#purchases-orders-get)                                         | Get order details                                   |
| [`purchases orders batch-get`](#purchases-orders-batch-get)                             | Batch get orders (up to 1000)                       |
| [`purchases orders refund`](#purchases-orders-refund)                                   | Refund an order                                     |
| [`purchases orders review-refund`](#purchases-orders-review-refund)                     | Respond to a chargeback review                      |

## `purchases get`

Get product purchase details using both v1 and v2 API endpoints.

### Synopsis

```bash
gpc purchases get <product-id> <token>
```

### Options

No command-specific options.

### Example

```bash
gpc purchases get coins_100 "purchase-token-abc123" \
  --app com.example.myapp
```

```json
{
  "purchaseState": 0,
  "consumptionState": 0,
  "developerPayload": "",
  "orderId": "GPA.1234-5678-9012-34567",
  "purchaseType": 0,
  "acknowledgementState": 1,
  "purchaseTimeMillis": "1741046400000",
  "regionCode": "US"
}
```

---

## `purchases acknowledge`

Acknowledge a product purchase. Required for all purchases to prevent automatic refund after 3 days.

### Synopsis

```bash
gpc purchases acknowledge <product-id> <token> [options]
```

### Options

| Flag        | Short | Type     | Default | Description              |
| ----------- | ----- | -------- | ------- | ------------------------ |
| `--payload` |       | `string` |         | Developer payload string |

### Example

```bash
gpc purchases acknowledge coins_100 "purchase-token-abc123" \
  --app com.example.myapp
```

With developer payload:

```bash
gpc purchases acknowledge coins_100 "purchase-token-abc123" \
  --app com.example.myapp \
  --payload "user_id=12345"
```

Preview without acknowledging:

```bash
gpc purchases acknowledge coins_100 "purchase-token-abc123" \
  --app com.example.myapp \
  --dry-run
```

---

## `purchases consume`

Consume a consumable product purchase, allowing the user to buy it again.

### Synopsis

```bash
gpc purchases consume <product-id> <token>
```

### Options

No command-specific options.

### Example

```bash
gpc purchases consume coins_100 "purchase-token-abc123" \
  --app com.example.myapp
```

---

## `purchases subscription get`

Get subscription purchase details using the v2 Purchases API.

### Synopsis

```bash
gpc purchases subscription get <token>
```

### Options

No command-specific options.

### Example

```bash
gpc purchases subscription get "sub-token-xyz789" \
  --app com.example.myapp
```

```json
{
  "kind": "androidpublisher#subscriptionPurchaseV2",
  "lineItems": [
    {
      "productId": "premium_monthly",
      "expiryTime": "2026-04-09T12:00:00Z",
      "autoRenewingPlan": {
        "autoRenewEnabled": true
      }
    }
  ],
  "subscriptionState": "SUBSCRIPTION_STATE_ACTIVE",
  "regionCode": "US"
}
```

::: tip Subscription Recovery (I/O 2026)

Google extended the account recovery window from **30 to 60 days** for failed payments. Top developers reported up to 18% reduction in involuntary churn.

Two new fields on `SubscriptionPurchaseV2` (added in GPC v0.9.76) give visibility into payment failures:

- **`onHoldStateContext`** -- present when `subscriptionState` is `SUBSCRIPTION_STATE_ON_HOLD`. Contains `renewalDeclined.pendingOrderId` from the declined renewal.
- **`inGracePeriodStateContext`** -- present when `subscriptionState` is `SUBSCRIPTION_STATE_IN_GRACE_PERIOD`. Contains `renewalDeclined.pendingOrderId` during the retry window.

GPC v0.9.79 also surfaces two top-level convenience fields so you do not need to drill into the state context objects:

- **`onHoldPendingOrderId`** -- the pending order ID when the subscription is on hold.
- **`gracePeriodPendingOrderId`** -- the pending order ID when the subscription is in grace period.

A new delayed charging optimization lets low-risk users keep access while payment retries happen in the background. No GPC configuration changes needed.
:::

In table output, a subscription with per-user retention offers targeted at it shows a `targetedOffers` row, for example `retention-peruser-30off (activated 2026-12-03T15:04:05Z)`. JSON output keeps Google's `lineItems[].developerTargetedOffers` as returned.

A subscription with a plan transition (for example after the subscriber accepted a retention offer, or on a student plan with a transition target) shows a `planTransition` row with the state and the target offer (or base plan), for example `IN_PROGRESS retention-50off-2m`, plus a `transitionAt` row with the expected time and, once the transition is in progress, a `transitionPrice` row. The target names its subscription when it is a different one, for example `SCHEDULED premium_subscription/standard-monthly`. A base plan with a transition target reports that target even before anything is scheduled; the row then reads `target standard-monthly (not scheduled)`. The expected time can move later if the renewal shifts (pause, account hold). JSON output keeps `lineItems[].autoRenewingPlan.planTransitionDetails` as returned.

---

## `purchases subscription target-offer`

Target a per-user retention offer at one subscriber, so that only this purchase sees it in the Play Store's cancellation flow. The offer's targeting must be `{ "retentionPerUserRule": {} }` (see [`subscriptions offers template retention --per-user`](./subscriptions.md)) and it must have been activated at least once.

### Synopsis

```bash
gpc purchases subscription target-offer <token> --offer <offer-id>
```

### Options

| Flag      | Short | Type     | Default        | Description                                            |
| --------- | ----- | -------- | -------------- | ------------------------------------------------------ |
| `--offer` |       | `string` | **(required)** | Offer id; its targeting must be `retentionPerUserRule` |

Asks for confirmation when interactive. It changes the price this subscriber is offered, so a non-interactive run (CI, piped stdin, `--no-interactive`) needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`). Supports `--dry-run`, which needs no `--yes`, and `--json`.

### Example

```bash
gpc purchases subscription target-offer "sub-token-xyz789" \
  --offer retention-peruser-30off \
  --app com.example.app
```

```json
{
  "offerId": "retention-peruser-30off",
  "targeted": true
}
```

Targeting is idempotent: running it again on the same offer only updates its activation time. Several offers can be targeted at one subscription. Google removes the targeting 60 days after the subscription expires, and it does not carry over to a new purchase token.

### Errors

| Code                    | Exit | When                                                                                       |
| ----------------------- | ---- | ------------------------------------------------------------------------------------------ |
| `OFFER_ID_REQUIRED`     | 2    | `--offer` is empty                                                                         |
| `OFFER_NOT_PER_USER`    | 4    | The offer's targeting is not `retentionPerUserRule`                                        |
| `OFFER_NEVER_ACTIVATED` | 4    | The offer is not on the subscription's current base plan, or it is a draft never activated |
| `SUBSCRIPTION_EXPIRED`  | 4    | The subscription has already expired                                                       |
| `API_NOT_FOUND`         | 4    | Google does not know this purchase token for this app                                      |

Google documents these failures by status, not by message text. GPC uses the specific code when Google's message names the cause; otherwise Google's error passes through as `API_HTTP_400` with its own message. Google's text is always kept in the error's `details`.

---

## `purchases subscription untarget-offer`

Remove a per-user retention offer targeting from one subscriber. Removing an offer that is not targeted succeeds and changes nothing.

### Synopsis

```bash
gpc purchases subscription untarget-offer <token> --offer <offer-id>
```

### Options

| Flag      | Short | Type     | Default        | Description |
| --------- | ----- | -------- | -------------- | ----------- |
| `--offer` |       | `string` | **(required)** | Offer id    |

Asks for confirmation when interactive. It changes the price this subscriber is offered, so a non-interactive run (CI, piped stdin, `--no-interactive`) needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`). Supports `--dry-run`, which needs no `--yes`, and `--json`.

### Example

```bash
gpc purchases subscription untarget-offer "sub-token-xyz789" \
  --offer retention-peruser-30off \
  --app com.example.app
```

```json
{
  "offerId": "retention-peruser-30off",
  "targeted": false
}
```

---

## `purchases subscription cancel`

Cancel an active subscription. The subscription remains active until the end of the current billing period.

::: warning Deprecated
Google deprecated the v1 `subscriptions.cancel` method. It shuts down on August 31, 2028. Use [`purchases subscription cancel-v2`](#purchases-subscription-cancel-v2), which also supports cancellation types.
:::

### Synopsis

```bash
gpc purchases subscription cancel <subscription-id> <token>
```

### Options

No command-specific options.

It changes what the subscriber pays, so a non-interactive run (CI, piped stdin, `--no-interactive`) needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`). `--dry-run` needs no `--yes`.

### Example

```bash
gpc purchases subscription cancel premium_monthly "sub-token-xyz789" \
  --app com.example.myapp
```

---

## `purchases subscription defer`

Defer a subscription's expiry date to a later time.

::: warning Deprecated
Google deprecated the v1 `subscriptions.defer` method. It shuts down on August 31, 2028. Use [`purchases subscription defer-v2`](#purchases-subscription-defer-v2), which also supports add-ons. v1 `subscriptions.get` shuts down a year earlier, on August 31, 2027. GPC reads the current expiry through the v2 `subscriptionsv2.get` method instead, so this command works until August 31, 2028.
:::

### Synopsis

```bash
gpc purchases subscription defer <subscription-id> <token> --expiry <iso-date>
```

### Options

| Flag       | Short | Type     | Default        | Description                                                                   |
| ---------- | ----- | -------- | -------------- | ----------------------------------------------------------------------------- |
| `--expiry` |       | `string` | **(required)** | New expiry, an RFC 3339 time with a time zone, such as `2026-12-31T23:59:59Z` |

### Example

```bash
gpc purchases subscription defer premium_monthly "sub-token-xyz789" \
  --app com.example.myapp \
  --expiry 2026-06-01T00:00:00Z
```

```json
{
  "newExpiryTimeMillis": "1748736000000"
}
```

An invalid date, such as February 30 or a time without a zone, fails with `SUBSCRIPTION_EXPIRY_INVALID` (exit `2`) before anything is sent. The added time is free for the subscriber, so a non-interactive run needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`).

---

## `purchases subscription revoke`

Revoke a subscription immediately using the v2 API. The user loses access right away.

### Synopsis

```bash
gpc purchases subscription revoke <token>
```

### Options

| Flag            | Type     | Default    | Description                                               |
| --------------- | -------- | ---------- | --------------------------------------------------------- |
| `--refund-type` | `string` | `prorated` | `full`, `prorated`, or `item`                             |
| `--product-id`  | `string` | —          | Product ID to refund (required with `--refund-type item`) |
| `--etag`        | `string` | —          | Only revoke if the subscription still has this etag       |

::: warning Non-interactive runs need `--yes`
This command moves money and cannot be undone. In CI, with piped stdin, or with `--no-interactive`, it refuses to run without `--yes` (exit `2`, `CONFIRMATION_REQUIRED`). `--dry-run` never needs it.
:::

### Example

```bash
gpc purchases subscription revoke "sub-token-xyz789" \
  --app com.example.myapp
```

See [Etag guard](#etag-guard) to make the revoke conditional on the subscription's current state.

---

## `purchases voided`

List voided purchases (refunds, chargebacks, revocations).

### Synopsis

```bash
gpc purchases voided [options]
```

### Options

| Flag                        | Short | Type     | Default | Description                                                    |
| --------------------------- | ----- | -------- | ------- | -------------------------------------------------------------- |
| `--start-time`              |       | `string` |         | Start time in milliseconds since epoch                         |
| `--end-time`                |       | `string` |         | End time in milliseconds since epoch                           |
| `--type`                    |       | `number` | `0`     | Purchase type: `0` = in-app only, `1` = in-app + subscriptions |
| `--include-partial-refunds` |       | flag     |         | Include quantity-based partial refunds                         |
| `--max-results`             |       | `number` |         | Maximum results per page                                       |
| `--limit`                   |       | `number` |         | Maximum total results                                          |
| `--next-page`               |       | `string` |         | Resume from pagination token                                   |

::: info Rate Limit
The voided purchases API is limited to 6,000 requests per day and 30 requests per 30 seconds.
:::

### Example

List all voided purchases:

```bash
gpc purchases voided --app com.example.myapp
```

List voided purchases in a time range:

```bash
gpc purchases voided \
  --app com.example.myapp \
  --start-time 1709251200000 \
  --end-time 1741046400000 \
  --max-results 50
```

::: info List output shape (v0.9.83+)
`purchases voided --json` returns a JSON envelope: `voidedPurchases`, a `nextPageToken` (`null` when there are no more pages), a `meta.count`, and a `message` when empty. Switch `jq '.[]'` to `jq '.voidedPurchases[]'`.
:::

---

## `purchases orders refund`

Refund an order by order ID. Google's `orders.refund` always issues a full refund; add `--revoke` to also remove the user's access. For a partial refund of a subscription, use [`purchases subscription revoke`](#purchases-subscription-revoke) with `--refund-type prorated`.

### Synopsis

```bash
gpc purchases orders refund <order-id> [options]
```

### Options

| Flag       | Type      | Default | Description                                                 |
| ---------- | --------- | ------- | ----------------------------------------------------------- |
| `--revoke` | `boolean` | `false` | Also revoke the purchase (the user loses access right away) |

::: warning Non-interactive runs need `--yes`
This command moves money and cannot be undone. In CI, with piped stdin, or with `--no-interactive`, it refuses to run without `--yes` (exit `2`, `CONFIRMATION_REQUIRED`). `--dry-run` never needs it.
:::

### Example

Refund, keep access:

```bash
gpc purchases orders refund "GPA.1234-5678-9012-34567" \
  --app com.example.myapp
```

Refund and revoke access, in CI:

```bash
gpc purchases orders refund "GPA.1234-5678-9012-34567" \
  --app com.example.myapp \
  --revoke \
  --yes
```

Preview without executing:

```bash
gpc purchases orders refund "GPA.1234-5678-9012-34567" \
  --app com.example.myapp \
  --revoke \
  --dry-run
```

## `purchases orders review-refund`

Respond to a chargeback request that Google Play has flagged for developer review.

### Chargeback disputes

When a user disputes a charge with their bank, Google Play sends a
`pendingRefundReviewNotification` [RTDN](/commands/rtdn) containing a `pendingRefundToken`
and the disputed `orderId`. You have **24 hours** to answer with a refund preference and any
evidence that the purchase was used. Play decides the outcome; your preference and usage
evidence are inputs to that decision, not the decision itself.

Decode the notification to get the token:

```bash
gpc rtdn decode "<base64-payload>" --output json
```

See Google's [Play Developer API release notes](https://developer.android.com/google/play/billing/play-developer-apis-release-notes)
for the API's announcement.

### Synopsis

```bash
gpc purchases orders review-refund <order-id> [options]
```

### Options

| Flag                           | Type      | Default | Description                                                       |
| ------------------------------ | --------- | ------- | ----------------------------------------------------------------- |
| `--pending-refund-token`       | `string`  | —       | Required. Token from the `pendingRefundReviewNotification` RTDN   |
| `--preference`                 | `string`  | —       | Required. `approve`, `decline`, or `neutral`                      |
| `--sample-content-provided`    | `boolean` | —       | Required. A free sample, trial, or functionality info was offered |
| `--no-sample-content-provided` | `boolean` | —       | Required. Nothing was offered before purchase                     |
| `--consumption-percent`        | `number`  | —       | How much of the purchase was consumed, 0-100 (sent as milliunits) |
| `--usage-events-file`          | `path`    | —       | JSON file with an array of consumption usage events (max 1,000)   |

::: warning Non-interactive runs need `--yes`
This command moves money and cannot be undone. In CI, with piped stdin, or with `--no-interactive`, it refuses to run without `--yes` (exit `2`, `CONFIRMATION_REQUIRED`). `--dry-run` never needs it.
:::

One of `--sample-content-provided` / `--no-sample-content-provided` is required — Google Play
has no default for it.

### Example

Decline the chargeback, with usage evidence:

```bash
gpc purchases orders review-refund "GPA.1234-5678-9012-34567" \
  --app com.example.app \
  --pending-refund-token "$PENDING_REFUND_TOKEN" \
  --preference decline \
  --sample-content-provided \
  --consumption-percent 82 \
  --usage-events-file ./usage-events.json
```

`usage-events.json` holds an array of consumption events:

```json
[
  {
    "consumptionTime": "2026-08-30T10:15:00Z",
    "consumptionItemDescription": "Opened chapter 4",
    "obfuscatedAccountId": "user-account-id",
    "ipAddress": "203.0.113.10",
    "location": { "regionCode": "US" }
  }
]
```

Every timestamp must be RFC 3339, `location.regionCode` is a required
[CLDR region code](https://cldr.unicode.org/) when a location is supplied, and lists longer
than 1,000 events are rejected.

Take no side, without evidence:

```bash
gpc purchases orders review-refund "GPA.1234-5678-9012-34567" \
  --app com.example.app \
  --pending-refund-token "$PENDING_REFUND_TOKEN" \
  --preference neutral \
  --no-sample-content-provided
```

Preview without executing:

```bash
gpc purchases orders review-refund "GPA.1234-5678-9012-34567" \
  --app com.example.app \
  --pending-refund-token "$PENDING_REFUND_TOKEN" \
  --preference approve \
  --sample-content-provided \
  --dry-run
```

## `purchases product get-v2`

Get product purchase details using the v2 API. Supports multi-offer one-time products.

### Synopsis

```bash
gpc purchases product get-v2 <token> [options]
```

### Example

```bash
gpc purchases product get-v2 "purchase-token-abc" --app com.example.myapp
```

---

## `purchases subscription cancel-v2`

Cancel a subscription using the v2 API. Supports the cancellation type parameter.

### Synopsis

```bash
gpc purchases subscription cancel-v2 <token> [options]
```

### Options

| Flag     | Type     | Description                                                                         |
| -------- | -------- | ----------------------------------------------------------------------------------- |
| `--type` | `string` | `USER_REQUESTED_STOP_RENEWALS` (default) or `DEVELOPER_REQUESTED_STOP_PAYMENTS`     |
| `--etag` | `string` | Only cancel if the subscription still has this etag (see [Etag guard](#etag-guard)) |

`USER_REQUESTED_STOP_RENEWALS` stops the next renewal; the subscription can be restored. `DEVELOPER_REQUESTED_STOP_PAYMENTS` stops the next payment and cannot be restored; for an installment subscription the user no longer finishes the commitment period. Neither type refunds anything (use `revoke` to refund). Both change what the subscriber pays, so a non-interactive run needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`). Any other `--type`, including an empty one, fails with `CANCELLATION_TYPE_INVALID` (exit `2`) before anything is sent.

### Example

```bash
gpc purchases subscription cancel-v2 "purchase-token-abc" \
  --type DEVELOPER_REQUESTED_STOP_PAYMENTS \
  --app com.example.myapp
```

::: tip
The v1 `cancel` command requires both `subscription-id` and `token`. The v2 `cancel-v2` only requires the `token` and supports cancellation types.
:::

### Etag guard

`cancel-v2`, `cancel-transition` and `revoke` accept `--etag`. Google then applies the request only if the subscription has not changed since you read it, for example after the subscriber accepted a retention offer or renewed. Read the current etag first:

```bash
ETAG=$(gpc purchases subscription get "purchase-token-abc" --output json | jq -r .etag)
gpc purchases subscription cancel-v2 "purchase-token-abc" --etag "$ETAG" --yes
```

If the subscription changed in between, Google rejects the request and the command fails with `SUBSCRIPTION_ETAG_MISMATCH` (exit `4`): read it again, check it is still in the state you expect, and retry with the current etag. GPC retries timeouts and server errors, so if an earlier attempt timed out, the mismatch can mean that attempt was applied; `subscription get` shows which. Use `jq -r` so the etag is passed without quotes. A blank `--etag` (for example an unset CI variable) fails with `SUBSCRIPTION_ETAG_BLANK` (exit `2`) instead of running without the guard. Without `--etag`, these commands act on whatever state the subscription is in.

---

## `purchases subscription cancel-transition`

Cancel a plan change that has not taken effect yet: a scheduled move to another base plan. The subscriber stays on the current plan. Google [documents the method](https://developer.android.com/google/play/billing/subscription-transition-plans) since December 8, 2026, but not its error responses, and GPC has not recorded real ones yet, so the command stays marked experimental.

Only a tentative transition can be cancelled; a definite one cannot. Cancel before Google Play creates the renewal order for the transition, typically 24 to 48 hours before the expected transition time (up to 5 days in some regions).

### Synopsis

```bash
gpc purchases subscription cancel-transition <token> --product-id <id> [options]
```

### Options

| Flag           | Type     | Description                                                                         |
| -------------- | -------- | ----------------------------------------------------------------------------------- |
| `--product-id` | `string` | Required. The subscription product of this purchase                                 |
| `--etag`       | `string` | Only cancel if the subscription still has this etag (see [Etag guard](#etag-guard)) |

The change affects what the subscriber pays, so a non-interactive run needs `--yes`. Without it the command fails with `CONFIRMATION_REQUIRED` (exit `2`). `--dry-run` sends nothing and needs no `--yes`.

### Example

```bash
gpc purchases subscription cancel-transition "purchase-token-abc" \
  --product-id premium \
  --app com.example.app \
  --yes
```

### `purchases subscription schedule-transition`

Experimental. Schedule a move to the base plan's transition target (for example from a student plan to the standard plan). The [Plan transitions guide](../guide/plan-transitions.md) walks through the whole flow.

```bash
gpc purchases subscription schedule-transition "purchase-token-abc" \
  --product-id student_subscription \
  --mode tentative \
  --in-days 365 \
  --app com.example.app
```

| Flag                       | Description                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `--product-id <id>`        | The subscription on the purchase to move (required)                                                                                     |
| `--mode <mode>`            | `tentative` (can be cancelled until Google Play creates the renewal order) or `definite` (can never be cancelled). Required, no default |
| `--effective-after <time>` | RFC 3339 time with a zone; the move happens at the first renewal on or after it                                                         |
| `--in-days <n>`            | Days from now instead of `--effective-after` (pass exactly one)                                                                         |
| `--etag <etag>`            | Apply only if the subscription has not changed since you read it                                                                        |

GPC checks before sending anything: the time must be 30 to 397 days ahead, and it reads the purchase first and refuses if the product is not on it, its base plan has no transition target, or a transition is already scheduled or was completed. A transition target applies only to purchases made after it was set. Non-interactive runs need `--yes`; `--dry-run` prints the request without sending it.

The request does not name the plan to move to: Google uses the transition target set on the base plan (`transitionTargetConfig`). It sets `earliestTransitionEffectiveTime` (Google requires 30 to 397 days ahead; the transition happens at the first renewal on or after it) and exactly one of `tentativeTransition: {}` (can be cancelled) or `definiteTransition: {}` (cannot). A purchase can have one transition at a time and transitions once in its lifetime.

---

## `purchases subscription defer-v2`

Defer a subscription renewal using the v2 API. Supports subscriptions with add-ons.

### Synopsis

```bash
gpc purchases subscription defer-v2 <token> --duration <seconds> [options]
```

### Options

| Flag                   | Type     | Required | Description                                          |
| ---------------------- | -------- | -------- | ---------------------------------------------------- |
| `--duration <seconds>` | `string` | Yes      | Duration to defer by (e.g. `2592000s` for 30 days)   |
| `--etag <etag>`        | `string` | No       | Subscription etag (fetched automatically if omitted) |

The added time is free for the subscriber, so a non-interactive run needs `--yes`, or it fails with `CONFIRMATION_REQUIRED` (exit `2`). `--dry-run` needs no `--yes`.

### Example

```bash
gpc purchases subscription defer-v2 "purchase-token-abc" \
  --duration 2592000s \
  --app com.example.myapp
```

---

## `purchases orders get`

Get order details by order ID.

### Synopsis

```bash
gpc purchases orders get <order-id> [options]
```

### Example

```bash
gpc purchases orders get "GPA.1234-5678-9012-34567" --app com.example.myapp
```

---

## `purchases orders batch-get`

Retrieve multiple orders in a single request (up to 1000 order IDs).

### Synopsis

```bash
gpc purchases orders batch-get --ids <order-ids> [options]
```

### Options

| Flag    | Type     | Required | Description                          |
| ------- | -------- | -------- | ------------------------------------ |
| `--ids` | `string` | Yes      | Comma-separated order IDs (max 1000) |

### Example

```bash
gpc purchases orders batch-get \
  --ids "GPA.1234,GPA.5678,GPA.9012" \
  --app com.example.myapp \
  --output json
```

---

## Related

- [subscriptions](./subscriptions) -- Subscription product management
- [one-time-products](./one-time-products) -- One-time product management (alias: `otp`)
- [iap](./iap) -- Legacy in-app product management
- [external-transactions](./external-transactions) -- Alternative billing transactions
- [reports](./reports) -- Financial reports
