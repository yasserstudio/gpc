# Plan Transitions

A plan transition moves a subscriber from one auto-renewing base plan to another at a renewal, without a cancellation or a new purchase. The common case is a student plan: a subscriber pays a student price while they stay eligible, and moves to the standard plan when they stop re-verifying. GPC sets up the catalog for it, schedules and cancels transitions on single purchases, checks each request against Google's rules before it is sent, and reads the transition state back.

Your backend decides who is eligible. Google Play does not verify students. It sends the notices, shows the target plan and price at checkout, and switches the plan at the renewal.

::: warning Experimental
`schedule-transition` and `cancel-transition` are [experimental](../reference/stability.md): Google documents no error responses for them beyond a stale etag, and GPC has not recorded real ones yet. Their flags and output may still change in a minor release.
:::

## How it works

1. **Catalog:** the student base plan names a transition target (`transitionTargetConfig`), for example the standard monthly plan.
2. **Purchase:** a subscriber buys the student plan. Google Play shows the target plan and its price in the checkout.
3. **Schedule:** when the subscriber's eligibility is about to end, your backend schedules a transition. Google Play moves the plan at the first renewal on or after the time you give.
4. **Re-verify or move:** if the subscriber re-verifies, cancel the transition and schedule a new one for the next period. If not, the subscriber moves to the target plan at that renewal, with the same purchase token.

## Before you start

- Both base plans are **auto-renewing**. Prepaid plans, installment plans and subscriptions with add-ons cannot transition.
- Both base plans belong to the same app. They can be in the same subscription or in two different ones.
- The target has the **same billing period** as the student plan, and sells in at least every region the student plan sells in.
- The student plan is not the backwards-compatible base plan.
- Transitions are not supported in India, Israel, Korea and Romania.
- Set up [RTDN](../commands/rtdn.md) with a backend that reads the subscription after each notification.
- In your app, use Play Billing Library 9.2.1 or later to read `TransitionPlanDetails`, and show the eligibility rules, the re-verification schedule, and both prices before the purchase. Google's Subscriptions policy requires these disclosures from January 27, 2027 for any subscription with an ongoing eligibility-based discount: the eligibility criteria, how you verify them, and how the price and benefits change when eligibility ends.

## Set up the catalog

Add `transitionTargetConfig` to the student base plan in your subscription JSON:

```json
{
  "productId": "student_subscription",
  "listings": [
    {
      "languageCode": "en-US",
      "title": "Student Subscription",
      "description": "Discounted monthly plan for eligible students."
    }
  ],
  "basePlans": [
    {
      "basePlanId": "student-monthly",
      "autoRenewingBasePlanType": { "billingPeriodDuration": "P1M" },
      "regionalConfigs": [
        {
          "regionCode": "US",
          "newSubscriberAvailability": true,
          "price": { "currencyCode": "USD", "units": "4", "nanos": 990000000 }
        }
      ],
      "transitionTargetConfig": {
        "productId": "premium_subscription",
        "basePlanId": "standard-monthly"
      }
    }
  ]
}
```

Create it, then activate the student plan once the target plan is active:

```bash
gpc subscriptions create --file student.json --app com.example.app
gpc subscriptions base-plans activate premium_subscription standard-monthly --app com.example.app
gpc subscriptions base-plans activate student_subscription student-monthly --app com.example.app
```

To add a target to an existing plan, use `gpc subscriptions update student_subscription --file student.json --update-mask basePlans`. Google checks the catalog rules above and rejects a plan that breaks them.

A target applies only to purchases made after it was set. Subscribers who bought earlier keep the target that was active when they subscribed, or none.

## Schedule a transition

When a subscriber's eligibility is about to end, schedule the move:

```bash
gpc purchases subscription schedule-transition "<purchase-token>" \
  --product-id student_subscription \
  --mode tentative \
  --in-days 365 \
  --app com.example.app
```

Use `--effective-after 2027-09-01T00:00:00Z` instead of `--in-days` for a fixed date. The time must be **30 to 397 days ahead**. The request does not name the target: Google uses the one on the base plan.

The time you give is the earliest moment the subscriber stops being eligible. Google Play moves the plan at the first renewal on or after it, so the subscriber keeps the price for the period they already paid. The output shows that renewal as the expected transition time.

Pick the mode for the case:

|                   | Tentative                                                  | Definite                                                    |
| ----------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| Use it when       | The subscriber can still stay, for example by re-verifying | The subscriber can never stay, for example after graduation |
| Can you cancel it | Yes, until Google Play creates the renewal order           | Never                                                       |
| GPC flag          | `--mode tentative`                                         | `--mode definite`                                           |

There is no default mode, so a definite transition is never sent by accident. GPC asks for confirmation; a non-interactive run needs `--yes`. Add `--dry-run` to see the computed time, the mode and the target without sending anything.

Before it sends the request, GPC reads the purchase and stops if the product is not on it, if its base plan has no transition target, or if a transition is already scheduled or was completed. A purchase can have one transition at a time and transitions once in its lifetime.

## Keep a subscriber who re-verifies

Cancel the tentative transition, then schedule a new one for the next eligibility period:

```bash
gpc purchases subscription cancel-transition "<purchase-token>" \
  --product-id student_subscription --app com.example.app --yes

gpc purchases subscription schedule-transition "<purchase-token>" \
  --product-id student_subscription --mode tentative --in-days 365 \
  --app com.example.app --yes
```

Cancel before Google Play creates the renewal order for the transition: typically 24 to 48 hours before the expected transition time, and up to 5 days before in some regions. After that, the transition happens.

To guard against a subscription that changed since you last read it, pass `--etag` with the value from `gpc purchases subscription get "<purchase-token>" --output json`. Google then rejects a stale request, which GPC reports as `TRANSITION_PRECONDITION_FAILED`.

## Check the state

```bash
gpc purchases subscription get "<purchase-token>" --app com.example.app
```

The table output shows the transition in three rows:

| Row               | Example                                                        | When                                          |
| ----------------- | -------------------------------------------------------------- | --------------------------------------------- |
| `planTransition`  | `target premium_subscription/standard-monthly (not scheduled)` | The base plan has a target, nothing scheduled |
| `planTransition`  | `SCHEDULED premium_subscription/standard-monthly`              | A transition is scheduled                     |
| `transitionAt`    | `2027-10-01T12:00:00Z`                                         | Scheduled or in progress                      |
| `transitionPrice` | `9.99 USD`                                                     | In progress (30 days before the renewal)      |

The target names its subscription only when it differs from the purchase's own.

`SCHEDULED` turns into `IN_PROGRESS` 30 days before the renewal, when Google Play emails the subscriber and adds the target price. In JSON the details are in `lineItems[].autoRenewingPlan.planTransitionDetails`.

If the subscription pauses or goes on account hold, the renewal moves and Google Play moves the expected transition time with it. You do not need to schedule again.

## Notifications

Google sends RTDN `SUBSCRIPTION_PLAN_TRANSITION_UPDATED` (type 21) when a transition is scheduled, when it enters the 30-day notice window, and when it is cancelled. The notification carries no details, so read the subscription after each one:

```bash
gpc rtdn decode "<base64-payload>"
gpc purchases subscription get "<purchase-token>" --app com.example.app
```

Type 21 is not sent when the plan actually changes. That renewal arrives as `SUBSCRIPTION_RENEWED` (type 2).

## After the move

- The purchase token stays the same, even when the target is in another subscription. Google issues no new token and sets no `linkedPurchaseToken`, so there is nothing new to acknowledge.
- **Same subscription:** one line item, now on the target base plan, with the transition state `COMPLETED`.
- **Different subscription:** two line items. The old one has expired (`autoRenewEnabled` false, state `COMPLETED`); the new one is active on the target.
- Offer phases still running on the student plan, such as a free trial, are forfeited. The subscriber pays the target's base price.
- The price charged is the target's price on the notice date, 30 days before the renewal, not the price when the subscriber first bought the student plan.

## Test it

Add a license tester in Play Console under **Settings > License testing**. Test subscriptions renew fast, so you can watch a transition reach `COMPLETED`. See Google's [test guide for transition plans](https://developer.android.com/google/play/billing/test#test-transition-plans).

## Related

- [`purchases subscription schedule-transition`](../commands/purchases.md#purchases-subscription-schedule-transition) and [`cancel-transition`](../commands/purchases.md#purchases-subscription-cancel-transition): every flag
- [Plan transition errors](../advanced/error-codes.md#transition-plan-transition-errors): what each `TRANSITION_*` code means
- [Retention offers](./retention-offers.md): the other way a subscription changes plan at renewal
- [`rtdn decode`](../commands/rtdn.md#rtdn-decode): read notifications
- Google's guide: [Subscription transition plans](https://developer.android.com/google/play/billing/subscription-transition-plans)
