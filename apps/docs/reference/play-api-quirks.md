---
outline: deep
---

# Google Play API Quirks

The Google Play Developer API sometimes does something different from what its reference docs and type definitions say. This page lists each mismatch we have hit while building GPC. For each one you get the symptom, what Google really does, the GPC version that handles it, and what to do if you call the API yourself.

Every entry comes from a real API response or a user report, not from reading the docs. If you build on the API directly (with `@gpc-cli/api` or any other client), check this list before you trust a type definition.

## At a glance

| Quirk                                                                                            | API                      | Symptom                                        | Handled since |
| ------------------------------------------------------------------------------------------------ | ------------------------ | ---------------------------------------------- | ------------- |
| [Incomplete App content declaration looks like a permission error](#app-content-declaration-403) | Android Publisher        | Plain 403 that mentions "permissions"          | v0.9.94       |
| [One-time product PATCH route is lowercase](#onetimeproducts-patch-is-lowercase)                 | Android Publisher        | HTML 404 on create and update                  | v0.9.96       |
| [No single-offer routes for one-time products](#no-single-otp-offer-routes)                      | Android Publisher        | 404 on offer get, create, update, delete       | v0.9.96       |
| [changesNotSentForReview: "required" and "must not be set"](#changesnotsentforreview)            | Android Publisher        | Two errors that name the same parameter        | v0.9.97       |
| [users.list accepts only pageSize=-1](#users-list-pagesize)                                      | Android Publisher        | 400 "Pagination is not currently available"    | v0.9.98       |
| [MetricRow.metrics is an array, not a map](#metricrow-metrics-is-an-array)                       | Play Developer Reporting | Metric lookups by name always come back empty  | v1.0.0-rc.2   |
| [Some vitals metric sets need a dimension](#required-vitals-dimensions)                          | Play Developer Reporting | 400 "Required dimensions [startType]"          | v1.0.0-rc.2   |
| [Vitals data lags more than two days](#vitals-data-freshness)                                    | Play Developer Reporting | 400 "end_date should be at most the freshness" | v1.0.0-rc.2   |

## Android Publisher API

### App content declaration 403

**Symptom.** An upload or commit fails with a plain HTTP 403. The message often contains the word "permissions", for example when the Foreground Service declaration is missing: "...uses any Foreground Service permissions". It reads like the service account lacks access.

**What Google does.** Play blocks the request until a Play Console **App content** declaration (foreground services, data safety and similar) is complete. Your service account permissions are fine. Changing them does not help.

**How GPC handles it.** Since v0.9.94 (August 13, 2026, [GH #101](https://github.com/yasserstudio/gpc/issues/101)), GPC checks for declaration wording before it checks for permission wording. It reports [`API_DECLARATION_REQUIRED`](/advanced/error-codes) and quotes Google's message in full. `gpc preflight` also flags any `FOREGROUND_SERVICE*` permission in your AAB, so you can finish the declaration before you upload.

**If you call the API yourself.** Never treat "permission" in a 403 as proof of a credentials problem. Show Google's message as it is.

### onetimeproducts PATCH is lowercase

**Symptom.** Creating or updating a one-time product returns Google's generic HTML 404 page instead of a JSON error.

**What Google does.** The `monetization.onetimeproducts.patch` route uses lowercase `onetimeproducts/{productId}`, while get, list, delete and the batch methods use camelCase `oneTimeProducts`. Play matches routes case-sensitively. Creating a product goes through the same PATCH (with `allowMissing=true`), so it fails the same way.

**How GPC handles it.** Since v0.9.96 (August 30, 2026, [GH #107](https://github.com/yasserstudio/gpc/issues/107)), `gpc otp create` and `gpc otp update` send PATCH to the lowercase path. GPC's rate limiter matches paths without regard to case.

**If you call the API yourself.** Build each path from the discovery document, method by method. Do not assume one casing for the whole resource.

### No single OTP offer routes

**Symptom.** Getting, creating, updating or deleting a single one-time product offer returns 404.

**What Google does.** Google publishes no single-offer get, create, patch or delete for one-time product offers. Only the batch methods exist: `offers:batchGet`, `offers:batchUpdate` and `offers:batchDelete`, scoped to a purchase option.

**How GPC handles it.** Since v0.9.96, `gpc otp offers get|create|update|delete` call the batch methods with one item. They need `--purchase-option`, and the `-` wildcard is refused:

```bash
gpc otp offers get premium_upgrade launch_discount --purchase-option buy_once
```

**If you call the API yourself.** Wrap the batch methods. A single-offer route that seems to follow from the REST layout does not exist.

### changesNotSentForReview

**Symptom.** A commit fails with one of two errors, and both name the same parameter:

- "changes not sent for review" is required (the app has a rejected update)
- "The query parameter changesNotSentForReview must not be set to true. Please set it to false." (the app has no rejected update)

**What Google does.** `changesNotSentForReview=true` is accepted only while the app has a rejected update in Play Console. Otherwise it is refused.

**How GPC handles it.** GPC reports the two cases with separate codes. `API_CHANGES_NOT_SENT_FOR_REVIEW` tells you to add `--changes-not-sent-for-review`. Since v0.9.97 (September 8, 2026), `API_CHANGES_NOT_SENT_FOR_REVIEW_NOT_ALLOWED` tells you to drop it. The "must not be set" case is checked first, because both messages contain the parameter name.

**If you call the API yourself.** Match the "must not be set" wording before any broader match on the parameter name, or you will tell users to add the flag that caused the error.

### users.list pageSize

**Symptom.** Listing developer account users fails with 400 "Pagination is not currently available".

**What Google does.** `users.list` documents `pageSize` and `pageToken`, but rejects any `pageSize` other than `-1`, which returns every user at once.

**How GPC handles it.** Since v0.9.98 (September 23, 2026, PR [#114](https://github.com/yasserstudio/gpc/pull/114) by suropark), the client always sends `pageSize=-1` and ignores a caller's page size, which is now deprecated in `@gpc-cli/api`. `gpc users list` and `gpc users get` work again.

**If you call the API yourself.** Send `pageSize=-1` and do not paginate.

## Play Developer Reporting API

These three quirks were found when vitals gates were used on a real production app during the v1.0.0 release candidate. Unit tests had passed for a year, because their mocked responses copied the type definition instead of a real response.

### MetricRow.metrics is an array

**Symptom.** Reading a metric value by name always returns nothing, so threshold checks never fire.

**What Google does.** The `MetricRow` type describes `metrics` as a map keyed by metric name. The live API returns an **array** of `{ metric, decimalValue }` objects.

**How GPC handles it.** Since v1.0.0-rc.2 (October 10, 2026), GPC reads both shapes. Before that fix, `gpc watch --on-breach halt` could never fire.

**If you call the API yourself.** Find the entry whose `metric` field matches, and parse `decimalValue.value` as a number. Copy test fixtures from a real response.

### Required vitals dimensions

**Symptom.** A slow-start or error-count query fails with 400 "Required dimensions [startType]" (or `[reportType]`).

**What Google does.** `slowStartRateMetricSet` requires the `startType` dimension and `errorCountMetricSet` requires `reportType`. A query that sets its own dimensions without them is rejected.

**How GPC handles it.** Since v1.0.0-rc.2, GPC always sends the required dimension and adds any `--dim` you pass on top. Before this fix, `--dim` replaced the required dimension and the query failed, and `gpc vitals overview`, `gpc status` and `gpc vitals compare` dropped slow starts without telling you. Because the results are split by start type or report type, gates use the worst slice.

**If you call the API yourself.** Add the required dimension to every query for those metric sets, and combine slices yourself when you need one number.

### Vitals data freshness

**Symptom.** A vitals query that ends "two days ago" fails with 400 "end_date should be at most the current freshness". Before v1.0.0-rc.2, `gpc watch` and `gpc status` swallowed this error and showed no data.

**What Google does.** Data often lags more than two days, and any end date past the metric set's freshness is rejected.

**How GPC handles it.** Since v1.0.0-rc.2, GPC asks Google for each metric set's freshness and ends the query window there. It falls back to two days ago only when freshness is not available. The `gpc vitals` commands, `gpc watch` and `gpc status` all use the same rule.

**If you call the API yourself.** Read the freshness endpoint for the metric set first, and use its `latestEndTime` as your end date.

## Found another quirk?

Open an issue on [GitHub](https://github.com/yasserstudio/gpc/issues) with the request, the response, and the date. Leave out tokens and package names. GPC handles a quirk once it is confirmed against a real response, and then lists it here.

## Related

- [Error Codes](/advanced/error-codes): every GPC error code with its suggestion
- [API Deprecations](/reference/deprecations): Google's scheduled API shutdowns
- [API Coverage Map](/reference/api-coverage): which endpoints GPC calls
