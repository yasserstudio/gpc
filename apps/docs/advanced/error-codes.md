---
outline: deep
---

# Error Codes

GPC uses structured error handling with deterministic exit codes and machine-readable error objects. Every error includes a code, message, and suggestion for how to fix it.

## Exit Codes

| Code | Name             | Meaning                           | CI Action                                |
| ---- | ---------------- | --------------------------------- | ---------------------------------------- |
| `0`  | Success          | Command completed successfully    | Continue pipeline                        |
| `1`  | General Error    | Unclassified error                | Fail the job, investigate                |
| `2`  | Usage Error      | Invalid arguments or flags        | Fix the command invocation               |
| `3`  | Auth Error       | Authentication failed             | Check `GPC_SERVICE_ACCOUNT` secret       |
| `4`  | API Error        | Google Play API returned an error | Check permissions, retry if rate limited |
| `5`  | Network Error    | Network connectivity issue        | Retry the step                           |
| `6`  | Threshold Breach | Vitals metric exceeded threshold  | Halt rollout, alert team                 |
| `10` | Plugin Error     | Plugin failed to load or execute  | Check plugin configuration               |

### Using Exit Codes in CI Scripts

```bash
#!/bin/bash
# exit-code-handler.sh
gpc releases upload app.aab --track internal --json
EXIT_CODE=$?

case $EXIT_CODE in
  0)
    echo "Upload successful"
    ;;
  2)
    echo "Invalid arguments. Check command syntax."
    exit 2
    ;;
  3)
    echo "Auth failed. Is GPC_SERVICE_ACCOUNT set correctly?"
    exit 3
    ;;
  4)
    echo "API error. Check Play Console permissions."
    exit 4
    ;;
  5)
    echo "Network error. Retrying..."
    gpc releases upload app.aab --track internal --json
    ;;
  6)
    echo "Vitals threshold breached. Halting rollout."
    gpc releases rollout halt --track production --json
    exit 6
    ;;
  10)
    echo "Plugin error. Check plugin installation."
    exit 10
    ;;
  *)
    echo "Unexpected error: $EXIT_CODE"
    exit 1
    ;;
esac
```

### GitHub Actions Step Conditional

```yaml
- name: Upload release
  id: upload
  run: gpc releases upload app.aab --track internal --json
  continue-on-error: true

- name: Handle auth failure
  if: steps.upload.outcome == 'failure'
  run: |
    echo "::error::Upload failed. Check GPC_SERVICE_ACCOUNT and Play Console permissions."
    exit 1
```

## Error Format

Errors are plain text on stderr, never JSON, whatever `--output` you passed. Stdout stays empty and the exit code carries the category:

```
Error [AUTH_TOKEN_EXPIRED]: Access token has expired
Suggestion: Run 'gpc auth login' to re-authenticate
```

| Line          | Always present | Description                                         |
| ------------- | -------------- | --------------------------------------------------- |
| `Error [...]` | yes            | The code in brackets, then a human-readable message |
| `Suggestion:` | when available | Actionable fix                                      |
| `Details:`    | when available | The upstream API message, quoted verbatim           |

Parse errors in CI scripts:

```bash
gpc releases status --json >out.json 2>err.txt
STATUS=$?

if [[ $STATUS -ne 0 ]]; then
  CODE=$(sed -n 's/^Error \[\([A-Z_]*\)\].*/\1/p' err.txt)
  echo "Error: ${CODE:-unknown} (exit $STATUS)"
  cat err.txt
fi
```

## Error Code Prefixes

Error codes are namespaced by prefix to indicate the subsystem that generated the error.

### AUTH\_\* -- Authentication Errors

Exit code: `3`

| Code                  | Message                                  | Cause                                                                 | Fix                                                                                                    |
| --------------------- | ---------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `AUTH_NO_CREDENTIALS` | No credentials found                     | No service account key and no Application Default Credentials         | Set `GPC_SERVICE_ACCOUNT`, run `gpc auth login --service-account <path>`, or set up ADC                |
| `AUTH_FILE_NOT_FOUND` | Failed to read service account key file  | The key path in a flag, env var or config does not exist              | Check the path                                                                                         |
| `AUTH_INVALID_KEY`    | Service account key is invalid           | Not JSON, missing a required field, or not a `service_account` key    | Download a fresh service account key from Google Cloud Console                                         |
| `AUTH_TOKEN_FAILED`   | Could not get an access token            | Google refused the key (deleted or disabled) or ADC returned no token | Run `gpc auth clear-cache`, then check the key or `gcloud auth application-default print-access-token` |
| `AUTH_CACHE_INVALID`  | Cache directory must be an absolute path | A relative token cache directory, or a malformed cache key            | Use an absolute path for the cache directory                                                           |

### API\_\* -- Google Play API Errors

Exit code: `4`

GPC pattern-matches Google Play API error responses to provide specific, actionable error messages instead of raw API errors.

#### Upload & Release Errors

| Code                             | HTTP    | What happened                            | What to do                                                                                                                         |
| -------------------------------- | ------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `API_DUPLICATE_VERSION_CODE`     | 400/403 | Version code already uploaded            | Increment `versionCode` in build.gradle and rebuild. Check current: `gpc releases status --track production`                       |
| `API_VERSION_CODE_TOO_LOW`       | 400/403 | Version code lower than current          | Google Play requires increasing version codes. Check current: `gpc releases status --track <track>`                                |
| `API_PACKAGE_NAME_MISMATCH`      | 400/403 | AAB package doesn't match target app     | Verify `applicationId` in build.gradle matches the app. Check: `gpc config show`                                                   |
| `API_BUNDLE_TOO_LARGE`           | 400/413 | File exceeds Google's size limit         | AAB max: 2 GB, APK max: 1 GB. Check: `gpc preflight <file>`                                                                        |
| `API_INVALID_BUNDLE`             | 400     | Corrupted or malformed AAB/APK           | Ensure properly signed. Validate: `gpc preflight <file>`. Rebuild: `./gradlew bundleRelease`                                       |
| `API_RELEASE_NOTES_TOO_LONG`     | 400     | Release notes exceed 500 chars           | Shorten per language. Preview: `gpc releases notes get --track <track>`                                                            |
| `API_ROLLOUT_ALREADY_COMPLETED`  | 400     | Release already at 100% rollout          | Deploy a new version: `gpc releases upload --track <track>`                                                                        |
| `API_ROLLOUT_DECREASE_FORBIDDEN` | 400/403 | Attempted to decrease rollout percentage | Rollout percentages cannot go down. Halt the rollout first: `gpc releases rollout halt --track <track>`, then start a new release. |

#### Access & Session Errors

| Code                           | HTTP | What happened                                       | What to do                                                                      |
| ------------------------------ | ---- | --------------------------------------------------- | ------------------------------------------------------------------------------- |
| `API_APP_NOT_FOUND`            | 404  | App not in developer account                        | Verify package name. List apps: `gpc apps list`                                 |
| `API_TRACK_NOT_FOUND`          | 404  | Track doesn't exist                                 | Built-in: internal, alpha, beta, production. List custom: `gpc tracks list`     |
| `API_INSUFFICIENT_PERMISSIONS` | 403  | Service account missing permissions                 | Grant permissions in Play Console → Users and permissions. Verify: `gpc doctor` |
| `API_DECLARATION_REQUIRED`     | 403  | An App content declaration is incomplete            | Play Console → your app → Policy → App content. **Not** a permissions problem   |
| `API_METRIC_GAMES_ONLY`        | 403  | Vitals metric served to games only (slow rendering) | Expected for non-game apps. **Not** a permissions problem; nothing to change    |
| `API_EDIT_CONFLICT`            | 409  | Another edit session open                           | Wait and retry. GPC auto-retries once. Or discard stale edit in Play Console    |
| `API_ALREADY_EXISTS`           | 409  | The resource you tried to create is already there   | Use the matching `update` command instead of `create`                           |
| `API_EDIT_EXPIRED`             | 400  | Edit session expired (~1 hour TTL)                  | Safe to retry -- no data was lost. GPC opens a fresh edit automatically         |
| `API_ENDPOINT_RETIRED`         | 404  | Google removed the endpoint from its API            | Use the Play Console for this task. Currently affects `gpc games ... set-icon`  |

#### Review State Errors

| Code                                          | HTTP    | What happened                                                               | What to do                                                                                                                                          |
| --------------------------------------------- | ------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_CHANGES_NOT_SENT_FOR_REVIEW`             | 400/403 | App has a rejected update; API requires acknowledgement                     | Add `--changes-not-sent-for-review` to your command. Changes are applied but not sent for review. Submit for review manually from the Play Console. |
| `API_CHANGES_NOT_SENT_FOR_REVIEW_NOT_ALLOWED` | 400/403 | `--changes-not-sent-for-review` was sent but the app has no rejected update | Drop `--changes-not-sent-for-review` and re-run. The flag is only accepted while a rejected update is pending.                                      |
| `API_CHANGES_ALREADY_IN_REVIEW`               | 400     | Changes are already in review; committing would cancel the review           | Wait for the current review to complete, or re-run without `--error-if-in-review` to cancel and resubmit.                                           |

#### General API Errors

| Code               | HTTP | What happened             | What to do                                                 |
| ------------------ | ---- | ------------------------- | ---------------------------------------------------------- |
| `API_UNAUTHORIZED` | 401  | Invalid or expired token  | Re-authenticate: `gpc auth login`. Run: `gpc doctor`       |
| `API_FORBIDDEN`    | 403  | Generic permission denied | Check service account permissions. Run: `gpc doctor`       |
| `API_NOT_FOUND`    | 404  | Resource not found        | Verify package name and resource IDs. Run: `gpc apps list` |
| `API_RATE_LIMITED` | 429  | Too many requests         | GPC retries automatically with exponential backoff         |
| `API_SERVER_ERROR` | 5xx  | Google server error       | GPC retries automatically with exponential backoff         |
| `API_TIMEOUT`      | --   | Request exceeded timeout  | Increase timeout: `GPC_TIMEOUT=60000`                      |

### CONFIG\_\* -- Configuration Errors

Exit code: `2`

| Code                          | Message               | Cause                                                 | Fix                                                 |
| ----------------------------- | --------------------- | ----------------------------------------------------- | --------------------------------------------------- |
| `CONFIG_NOT_FOUND`            | Config file not found | No `.gpcrc.json` in project or user dir               | Run `gpc config init`                               |
| `CONFIG_VALIDATION_ERROR`     | Invalid config        | Config file has invalid fields                        | Run `gpc config show` to inspect                    |
| `CONFIG_MISSING_APP`          | No app specified      | `--app` flag and `GPC_APP` both missing               | Set `GPC_APP` or pass `--app`                       |
| `CONFIG_MISSING_DEVELOPER_ID` | No developer ID       | Required for user/grant commands                      | Set `GPC_DEVELOPER_ID` or pass `--developer-id`     |
| `CONFIG_INVALID_JSON`         | Malformed JSON        | Config file contains syntax errors                    | Validate with: `cat <file> \| python3 -m json.tool` |
| `CONFIG_INVALID_KEY`          | Invalid config key    | Key is empty, malformed, or a reserved prototype name | Use a valid alphanumeric profile/key name           |

### UPLOAD\_\* -- Upload Errors

Exit code: `1`

| Code                       | Message                 | Cause                                 | Fix                                        |
| -------------------------- | ----------------------- | ------------------------------------- | ------------------------------------------ |
| `UPLOAD_FILE_NOT_FOUND`    | File not found          | Upload file path does not exist       | Check the file path                        |
| `UPLOAD_INVALID_FORMAT`    | Invalid file format     | File is not a valid AAB or APK        | Verify the file was built correctly        |
| `UPLOAD_FILE_TOO_LARGE`    | File exceeds size limit | AAB/APK over 150MB                    | Reduce bundle size or use dynamic delivery |
| `UPLOAD_DUPLICATE_VERSION` | Duplicate version code  | Version code already used             | Increment `versionCode` in build.gradle    |
| `UPLOAD_MAPPING_INVALID`   | Invalid mapping file    | ProGuard/R8 mapping file is malformed | Check the mapping file format              |

### RELEASE\_\* -- Release Rollout Errors

Exit code: `2`. These are checked before anything is uploaded, including in dry runs.

| Code                       | Message                  | Cause                                                                                                                                                     | Fix                                                                                                        |
| -------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `RELEASE_INVALID_FRACTION` | Rollout out of range     | An SDK caller passed a `userFraction` outside 0 to 1 (the CLI checks `--rollout` is 1-100 first)                                                          | Use a fraction such as `0.1` for 10%; `1` is a full release                                                |
| `RELEASE_STATUS_CONFLICT`  | Rollout and status clash | `--rollout 100` with a `--status` other than `completed`, or a rollout below 100 with a `--status` other than `inProgress`/`halted` (Google rejects both) | Drop `--status`: a rollout below 100 becomes `inProgress`, and 100 (or no `--rollout`) becomes `completed` |

### PLUGIN\_\* -- Plugin Errors

Exit code: `10`

| Code                        | Message               | Cause                               | Fix                                           |
| --------------------------- | --------------------- | ----------------------------------- | --------------------------------------------- |
| `PLUGIN_NOT_FOUND`          | Plugin not found      | Plugin package not installed        | Install the plugin: `npm install <plugin>`    |
| `PLUGIN_INVALID_PERMISSION` | Invalid permission    | Plugin requests unknown permission  | Update the plugin or report to the author     |
| `PLUGIN_PERMISSION_DENIED`  | Permission denied     | Plugin not approved by user         | Run `gpc plugins approve <name>`              |
| `PLUGIN_LOAD_FAILED`        | Failed to load plugin | Plugin has syntax or runtime errors | Check plugin code or update to latest version |
| `PLUGIN_HOOK_FAILED`        | Hook execution failed | Plugin hook threw an error          | Check plugin logs; error is non-fatal         |

### NETWORK\_\* -- Network Errors

Exit code: `5`

| Code                         | Message               | Cause                            | Fix                                           |
| ---------------------------- | --------------------- | -------------------------------- | --------------------------------------------- |
| `NETWORK_TIMEOUT`            | Request timed out     | Server did not respond in time   | Increase `GPC_TIMEOUT` or retry               |
| `NETWORK_CONNECTION_REFUSED` | Connection refused    | Cannot reach API endpoint        | Check network connectivity and proxy settings |
| `NETWORK_DNS_FAILURE`        | DNS resolution failed | Cannot resolve API hostname      | Check DNS configuration                       |
| `NETWORK_PROXY_ERROR`        | Proxy error           | HTTPS proxy rejected the request | Check `HTTPS_PROXY` configuration             |
| `NETWORK_TLS_ERROR`          | TLS error             | Certificate validation failed    | Check `GPC_CA_CERT` or system certificates    |

### THRESHOLD\_\* -- Vitals Threshold Errors

A breached threshold has no error code: the command prints `✗ Threshold breached: <value> > <threshold>` and exits `6`.

| Code                       | Exit | Message                    | Cause                                                                                                                                                                                                                                      | Fix                                                                                                                                              |
| -------------------------- | ---- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `THRESHOLD_NO_DATA`        | 6    | No value to compare        | `--threshold` (or `releases rollout increase --vitals-gate`) found no metric value: wrong `--app`, data lag, no traffic                                                                                                                    | Check `--app` and widen `--days`; a gate never passes without data                                                                               |
| `THRESHOLD_INVALID`        | 2    | Threshold can't be reached | A rate threshold of 1 or more (rates are fractions: `0.02` = 2%), a non-number (including a blank string or `true`/`false` in `vitals.thresholds`; `null` counts as not set), or `--vitals-gate` with no `vitals.thresholds.crashRate` set | Write the fraction, e.g. `--threshold 0.02`; check `vitals.thresholds` too. `gpc status --threshold` takes percent instead: `crashes=2` means 2% |
| `STATUS_VITALS_UNREADABLE` | 4    | Gate not evaluated         | `gpc status` has a threshold set (`--threshold` or `vitals.thresholds`) but could not read the vitals                                                                                                                                      | Check the service account can read the Play Developer Reporting API, then `gpc status --refresh`                                                 |
| `STATUS_NO_CACHE`          | 2    | Cache can't answer         | `gpc status --cached` found no cache, or one without a requested section or for a different `--days`/`--review-days` window                                                                                                                | Drop `--cached`, or run once without it to refresh the cache                                                                                     |
| `TRAIN_GATE_NO_DATA`       | 6    | Train gate has no data     | `gpc train advance` found no crash or ANR value for its gate, so it stayed on the current stage                                                                                                                                            | Vitals lag 2 to 4 days; run `gpc train advance` again later                                                                                      |
| `TRAIN_CRASH_GATE_FAILED`  | 6    | Crash gate failed          | The crash rate is over the train's `gates.crashes.max` (a percentage); the train is paused                                                                                                                                                 | Investigate crashes, then resume the train                                                                                                       |
| `TRAIN_ANR_GATE_FAILED`    | 6    | ANR gate failed            | The ANR rate is over the train's `gates.anr.max` (a percentage); the train is paused                                                                                                                                                       | Investigate ANRs, then resume the train                                                                                                          |

### CHANGELOG\_\* -- Changelog Generation Errors

Exit code: `1`

Emitted by `gpc changelog generate` (v0.9.61+).

| Code                          | Message                                   | Cause                                             | Fix                                                                         |
| ----------------------------- | ----------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------- |
| `CHANGELOG_NO_TAG`            | No git tags found and --from not provided | Repo has no `v*` tag and no explicit `--from` ref | Pass `--from <ref>` explicitly, or create an initial tag (`git tag v0.0.1`) |
| `CHANGELOG_BAD_REF`           | Invalid `--from` or `--to` ref            | Ref does not resolve to a commit                  | Verify with `git rev-parse --verify <ref>`                                  |
| `CHANGELOG_FETCH_FAILED`      | Could not fetch changelog                 | GitHub API unreachable or returned an error       | Check network; view online at the docs site                                 |
| `CHANGELOG_VERSION_NOT_FOUND` | Version not found                         | Requested version does not exist in releases      | Run `gpc changelog --limit 10` to see available versions                    |

### Safety Errors

| Code                        | Exit | Message                     | Cause                                                                                                                                    | Fix                                                               |
| --------------------------- | ---- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `CONFIRMATION_REQUIRED`     | 2    | Confirmation required       | A refund, revocation, cancellation, defer or offer targeting ran non-interactively (CI, piped stdin, `--no-interactive`) without `--yes` | Add `--yes` once you are sure, or preview with `--dry-run`        |
| `IMAGE_SYNC_DIR_UNREADABLE` | 1    | Cannot read image directory | `listings images sync` found a local image directory it cannot read (permissions, volume ownership)                                      | Fix the directory permissions; nothing was changed on Google Play |
| `INVALID_PACKAGE_NAME`      | 2    | Invalid package name        | `--app`, `GPC_APP` or the config `app` is not a valid application ID (a stray space, or `-a=com.x`)                                      | Use `--app com.example.app` or `-a com.example.app`               |

### REPORT\_\* -- Bulk Report Errors

Emitted by `gpc reports` (v0.9.93+), which reads Play's bulk-report CSVs from the linked
Google Cloud Storage bucket.

| Code                        | Exit | Message                      | Cause                                                        | Fix                                                                                                         |
| --------------------------- | ---- | ---------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `REPORT_INVALID_MONTH`      | 2    | Invalid month format         | `--month` is not `YYYY-MM`                                   | Use e.g. `--month 2026-03`                                                                                  |
| `MISSING_REQUIRED_OPTION`   | 2    | Missing required option      | A required flag (`--month`, `--type`) was not provided       | Pass the flag named in the message                                                                          |
| `INVALID_REPORT_TYPE`       | 2    | Invalid report type          | Unknown `--type` / report type argument                      | Use one of the documented report types                                                                      |
| `INVALID_REPORT_DIMENSION`  | 2    | Invalid dimension            | Unknown `--dimension` value                                  | Use one of: overview, country, language, os_version, device, app_version, carrier, traffic_source           |
| `INVALID_LIMIT`             | 2    | Invalid --limit value        | `--limit` is not a positive integer                          | Pass a whole number, e.g. `--limit 50`                                                                      |
| `REPORT_BUCKET_UNKNOWN`     | 2    | Cannot determine bucket      | No `reports.bucket` and no `developerId` configured          | Set `developerId` (derives `pubsite_prod_<developerId>`) or pass `--bucket` / `GPC_REPORTS_BUCKET`          |
| `REPORT_BUCKET_INVALID`     | 2    | Malformed bucket name        | The bucket value is not a valid GCS bucket name              | Copy the exact URI from Play Console → Download reports                                                     |
| `REPORT_AUTH_REJECTED`      | 3    | Token rejected by GCS        | Credential itself was rejected (HTTP 401)                    | Check `gpc auth status` and the system clock, then retry                                                    |
| `REPORT_ACCESS_DENIED`      | 4    | Access denied reading bucket | Service account lacks the Play "download bulk reports" grant | Enable "View app information and download bulk reports (read-only)" in Play Console → Users and permissions |
| `REPORT_BUCKET_NOT_FOUND`   | 4    | Reports bucket not found     | Bucket name wrong for this account                           | Copy the exact URI from Play Console → Download reports                                                     |
| `REPORT_OBJECT_NOT_FOUND`   | 4    | No report for that month     | Report type/month/dimension combination not published (yet)  | List available files with `gpc reports list`; current-month reports publish after month end                 |
| `REPORT_LIST_FAILED`        | 4    | GCS list request failed      | Unexpected HTTP status from Cloud Storage                    | Retry; verify bucket and access if it persists                                                              |
| `REPORT_DOWNLOAD_FAILED`    | 4    | GCS download failed          | Unexpected HTTP status from Cloud Storage                    | Retry; re-list to confirm the object still exists                                                           |
| `REPORT_DECODE_FAILED`      | 4    | Report could not be decoded  | Corrupt transfer or malformed object                         | Re-download; compare with the Play Console download if it persists                                          |
| `REPORT_ARCHIVE_UNREADABLE` | 4    | Report archive unreadable    | Corrupt or unsupported ZIP archive                           | Save the raw archive (`--output-file report.zip`) and open it locally                                       |
| `REPORT_MULTIPLE_ENTRIES`   | 2    | Archive holds multiple CSVs  | Financial ZIP contains more than one CSV (stdout, non-JSON)  | Save the whole archive with `--output-file report.zip`, or use `--json`                                     |

### ORDER\_\* -- Order Refund Review Errors

Exit code: `2`

Emitted by `gpc purchases orders review-refund`, which submits chargeback-dispute evidence to Google Play.

| Code                          | Message                     | Cause                                                                                                                                              | Fix                                                                                                                                                                                          |
| ----------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORDER_REVIEW_REFUND_INVALID` | Invalid refund review input | `--sample-content-provided` unanswered, `--consumption-percent` not a plain 0-100 decimal, or `--usage-events-file` is not a JSON array of objects | Pass `--sample-content-provided` or `--no-sample-content-provided`, use e.g. `--consumption-percent 45.2`, and give the file an array like `[{ "consumptionTime": "2026-08-30T10:15:00Z" }]` |

An empty or whitespace-only `--consumption-percent` is treated as not provided, so a typo never claims "0% consumed" on your behalf.

### EXT_TXN\_\* -- External Transaction Refund Errors

| Code                     | Exit | Cause                                                                                                                                                         | Fix                                                  |
| ------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `EXT_TXN_REFUND_INVALID` | 2    | `gpc external-transactions refund`: neither or both of `--full` and `--partial-amount`, no `--refund-id` for a partial refund, or a bad amount or refund time | Follow the suggestion in the error. Nothing was sent |

### Retention Offer Creation Errors

Emitted by `gpc subscriptions offers create` and `offers update`. GPC checks the offer before anything is sent, so these errors (except `OFFER_ACTIVATE_FAILED`) mean nothing changed in Play Console. See [Retention Offers](/guide/retention-offers).

| Code                      | Exit | Cause                                                                                                 | Fix                                                                             |
| ------------------------- | ---- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `RETENTION_OFFER_INVALID` | 2    | A retention offer file breaks Google's retention rules. Every problem is listed                       | Fix each listed field; start from `gpc subscriptions offers template retention` |
| `RETENTION_FLAG_INVALID`  | 2    | A retention flag has a bad value, the times do not fit, or `offers update` targets a non-cohort offer | Follow the suggestion, for example `--discount 0.5` for 50% off                 |
| `BASE_PLAN_NOT_FOUND`     | 2    | The subscription has no base plan with that ID                                                        | Use a base plan ID from `gpc subscriptions get <product-id>`                    |
| `OFFER_ACTIVATE_FAILED`   | 4    | `--activate` failed after the draft was created, and Google gave no error code                        | Run the `gpc subscriptions offers activate` command shown in the error          |

### Subscription Catalog Errors

Google's answer when a subscription, base plan or offer is created, changed or deleted. GPC sends the request, so Google's text is kept in `details`.

| Code                          | Exit | Cause                                                                                            | Fix                                                                                                                                                        |
| ----------------------------- | ---- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_REGIONS_VERSION_TOO_OLD` | 4    | A region in the prices was added after the regions version sent (GPC sends `2022/02` by default) | Pass a newer `--regions-version`. Google lists the versions in [its help article](https://support.google.com/googleplay/android-developer/answer/10532353) |
| `API_REGIONS_VERSION_INVALID` | 4    | The `--regions-version` value does not exist                                                     | Use the latest version named in the error                                                                                                                  |
| `API_OFFER_NOT_DRAFT`         | 4    | `subscriptions offers delete` on an offer that has been activated. Google deletes only drafts    | Deactivate it instead: `gpc subscriptions offers deactivate <product-id> <base-plan-id> <offer-id>`                                                        |

### OFFER\_\* -- Retention Offer Targeting Errors

Mostly emitted by `gpc purchases subscription target-offer` and `untarget-offer`. Rows that name another command say so in the Cause column. For errors from Google, which documents these failures by status, not message text, GPC uses these codes only when Google's message names the cause; anything else passes through as `API_HTTP_400` with Google's message. Google's text is always kept in `details`.

| Code                               | Exit | Cause                                                                                                                      | Fix                                                                                                 |
| ---------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `OFFER_ID_REQUIRED`                | 2    | `--offer` is empty                                                                                                         | Pass the id of a per-user retention offer                                                           |
| `OFFER_NOT_PER_USER`               | 4    | The offer's targeting is not `retentionPerUserRule`                                                                        | Create one with `gpc subscriptions offers template retention --per-user`                            |
| `OFFER_NEVER_ACTIVATED`            | 4    | The offer is not on the subscription's current base plan, or is a never-activated draft                                    | Check `gpc subscriptions offers list`; activate a draft once with `subscriptions offers activate`   |
| `SUBSCRIPTION_EXPIRED`             | 4    | The subscription has already expired                                                                                       | Check its state with `gpc purchases subscription get <token>`                                       |
| `SUBSCRIPTION_LINE_ITEM_NOT_FOUND` | 2    | `purchases subscription defer`: the purchase token has no subscription with that ID                                        | Read `lineItems[].productId` from `gpc purchases subscription get <token> --output json`            |
| `SUBSCRIPTION_EXPIRY_UNKNOWN`      | 4    | `purchases subscription defer`: Google returned no expiry date for that subscription                                       | Check its state with `gpc purchases subscription get <token>`, or use `defer-v2`                    |
| `SUBSCRIPTION_EXPIRY_INVALID`      | 2    | `purchases subscription defer --expiry` is not a real date and time with a time zone (for example `2026-02-30`, or no `Z`) | Use a full RFC 3339 timestamp, for example `2026-12-31T23:59:59Z`                                   |
| `CANCELLATION_TYPE_INVALID`        | 2    | `purchases subscription cancel-v2 --type` is not one Google accepts (also an empty value)                                  | Use `USER_REQUESTED_STOP_RENEWALS` or `DEVELOPER_REQUESTED_STOP_PAYMENTS`, or leave out `--type`    |
| `PRODUCT_ID_REQUIRED`              | 2    | `purchases subscription cancel-transition`: `--product-id` was passed empty                                                | Pass the subscription product of the purchase, as shown by `gpc purchases subscription get <token>` |

### SUBSCRIPTION_ETAG\_\* -- Etag Guard Errors

Emitted by `gpc purchases subscription cancel-v2`, `revoke`, `cancel-transition` and `schedule-transition` when `--etag` is passed. For the two transition commands Google documents a stale etag as 400 `FAILED_PRECONDITION`, which GPC reports as `TRANSITION_PRECONDITION_FAILED` (below). For the others Google documents no specific response for a stale etag, so with an etag sent GPC reports a 409, a 412, or a 400 that is `ABORTED` or names the etag as a mismatch. A 400 `INVALID_ARGUMENT` (for example an etag still wrapped in quotes) passes through as `API_HTTP_400`. Google's text is always kept in `details`.

| Code                         | Exit | Cause                                                                           | Fix                                                                                                                                                        |
| ---------------------------- | ---- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUBSCRIPTION_ETAG_MISMATCH` | 4    | Google rejected the request because the subscription no longer matches the etag | Re-run `gpc purchases subscription get <token>`, check its state, retry with the current etag. If an earlier attempt timed out it may already have applied |
| `SUBSCRIPTION_ETAG_BLANK`    | 2    | `--etag` was passed empty                                                       | Pass the etag from `subscription get --output json`, or omit `--etag`                                                                                      |

### TRANSITION\_\* -- Plan Transition Errors

Emitted by `gpc purchases subscription schedule-transition` and `cancel-transition`. Both are [experimental](../reference/stability.md).

| Code                             | Exit | Cause                                                                                                                                      | Fix                                                                                                                                |
| -------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `TRANSITION_MODE_REQUIRED`       | 2    | `--mode` was not passed                                                                                                                    | Pass `--mode tentative` (can be cancelled) or `--mode definite` (can never be cancelled)                                           |
| `TRANSITION_MODE_INVALID`        | 2    | `--mode` is not `tentative` or `definite`                                                                                                  | Use one of those two values                                                                                                        |
| `TRANSITION_TIME_REQUIRED`       | 2    | Neither `--effective-after` nor `--in-days` was passed                                                                                     | Pass exactly one                                                                                                                   |
| `TRANSITION_TIME_CONFLICT`       | 2    | Both `--effective-after` and `--in-days` were passed                                                                                       | Pass exactly one                                                                                                                   |
| `TRANSITION_TIME_INVALID`        | 2    | The time is not RFC 3339 with a zone, or `--in-days` is not a whole number                                                                 | For example `2027-06-30T00:00:00Z` or `--in-days 365`                                                                              |
| `TRANSITION_TIME_OUT_OF_RANGE`   | 2    | The time is not 30 to 397 days ahead (the message names the computed date)                                                                 | Pick a time inside Google's window                                                                                                 |
| `TRANSITION_TARGET_MISSING`      | 4    | The purchase's base plan has no transition target                                                                                          | Set `transitionTargetConfig` on the base plan; it applies only to purchases made after it was set. Prepaid plans cannot transition |
| `TRANSITION_ALREADY_SCHEDULED`   | 4    | A transition is already scheduled or in progress                                                                                           | Check it with `subscription get`; cancel a tentative one with `cancel-transition` first                                            |
| `TRANSITION_ALREADY_COMPLETED`   | 4    | The purchase already transitioned once                                                                                                     | A purchase transitions once in its lifetime                                                                                        |
| `TRANSITION_PRECONDITION_FAILED` | 4    | Google answered 400 FAILED_PRECONDITION: a stale `--etag`, or a transition that can no longer change (definite, or past the renewal order) | Re-read with `subscription get` and retry with the current etag; a definite transition can never be cancelled                      |

`SUBSCRIPTION_LINE_ITEM_NOT_FOUND` (exit 2) also applies when `--product-id` is not on the purchase.

### WATCH\_\* -- Watch Errors

Exit code: `5`

Emitted by `gpc watch` (v0.9.67+).

| Code                   | Message                | Cause                             | Fix                                     |
| ---------------------- | ---------------------- | --------------------------------- | --------------------------------------- |
| `WATCH_WEBHOOK_FAILED` | Webhook returned error | Webhook endpoint returned non-2xx | Check the webhook URL and server status |

### SKILLS\_\* -- Agent Skill Install Errors

Emitted by `gpc install-skills`. The usage errors are raised before anything is fetched or written. See [install-skills](../commands/install-skills#errors).

| Code                      | Exit | Cause                                                             | Fix                                                               |
| ------------------------- | ---- | ----------------------------------------------------------------- | ----------------------------------------------------------------- |
| `SKILLS_REPO_INVALID`     | 2    | `--repo` is not a GitHub `owner/name`                             | Pass the repository as `owner/name`                               |
| `SKILLS_REF_REQUIRED`     | 2    | A custom `--repo` was given without `--ref`                       | Add `--ref <full commit sha>` so the install stays pinned         |
| `SKILLS_REF_INVALID`      | 2    | `--ref` is not a full 40-character lowercase commit sha           | Copy the full sha from `git rev-parse <tag>`                      |
| `SKILLS_COMMIT_NOT_FOUND` | 2    | The repository or the commit does not exist                       | Check `--repo` and `--ref`; the commit must be pushed             |
| `SKILL_NOT_FOUND`         | 2    | A `--skill` name is not in that commit (nothing was written)      | Run `gpc install-skills --list` for the names                     |
| `SKILLS_PIN_MISMATCH`     | 1    | The fetched commit is not the requested one (nothing was written) | Retry; if it repeats, report it, since the source may be tampered |
| `SKILLS_FETCH_FAILED`     | 5    | The commit could not be fetched (network or git error)            | Check the network and proxy settings, then retry                  |

### GIT\_\* -- Git Subprocess Errors

Exit code: `1`

Emitted by any command that shells out to `git` (`gpc changelog generate`, `gpc publish --notes-from-git`, `gpc releases upload --notes-from-git`, `gpc install-skills`).

| Code             | Message                             | Cause                                         | Fix                                                |
| ---------------- | ----------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| `GIT_NOT_FOUND`  | git is not available on this system | `git` binary not on `PATH`                    | Install git and ensure it's on `PATH`              |
| `GIT_NO_TAGS`    | No git tags found                   | Used by `--notes-from-git` when no tag exists | Create a tag or pass `--since <ref>` explicitly    |
| `GIT_LOG_FAILED` | Failed to read git log              | Bad ref, corrupt repo, or git error           | Verify the ref with `git rev-parse --verify <ref>` |

## Error Class Hierarchy

GPC uses a typed error hierarchy. All errors extend the base `GpcError` class.

```
GpcError (base)
├── AuthError
│   ├── TokenExpiredError
│   ├── InvalidCredentialsError
│   └── MissingCredentialsError
├── ApiError
│   ├── RateLimitError
│   ├── NotFoundError
│   ├── PermissionDeniedError
│   └── ValidationError
├── ConfigError
│   ├── ConfigNotFoundError
│   └── ConfigValidationError
└── PluginError
```

Every error instance includes:

```typescript
interface GpcError {
  code: string; // e.g., "AUTH_TOKEN_EXPIRED"
  message: string; // Human-readable description
  suggestion: string; // Actionable fix
  exitCode: number; // Process exit code (1-6, 10)
}
```

## Common Error Scenarios

### "Version code already used" on upload

```
Error [API_DUPLICATE_VERSION_CODE]: Version code 142 has already been uploaded to this app.

  Increment versionCode in your build.gradle (or build.gradle.kts) and rebuild.
  Check the current version with: gpc releases status --track production
```

**Fix:** Open `app/build.gradle` and increment `versionCode`. Rebuild and upload again.

### "Permission denied" on upload

```
Error [API_INSUFFICIENT_PERMISSIONS]: The service account does not have permission for this operation.

  In Google Play Console → Users and permissions → find your service account email.
  Grant the required permissions (e.g., 'Release to production' for uploads).
  Run gpc doctor to verify your credentials and permissions.
```

**Fix:** Go to Play Console → Users and permissions → find the service account email → grant "Release to production" or "Release to testing tracks".

### Upload blocked by a missing App content declaration

```
Error [API_DECLARATION_REQUIRED]: Google Play rejected this request pending an App content
declaration: You must let us know whether your app uses any Foreground Service permissions.

  This is not a service account permission problem — changing permissions will not fix it.
  Open Play Console → your app → Policy → App content and complete the declaration named above.
  Foreground service permissions, data safety, and similar declarations each gate releases independently.
```

Play returns a plain `403` when one of these declarations is incomplete, which looks identical
to a credentials failure at the HTTP level. Google's message names the specific declaration, and
GPC passes it through verbatim.

**Fix:** Open Play Console → your app → Policy → App content and complete the declaration Google
named. Granting the service account more permissions will not help. Common gates: foreground
service permissions, data safety, ads, target audience, and government apps.

**Catch it before uploading:** `gpc preflight <file>` emits an informational
`policy-app-content-declaration` finding when the AAB requests foreground service permissions,
so you can confirm the declaration is complete before spending an upload on it. The declaration
lives in Play Console and cannot be read from the AAB, so this is an advisory rather than a
pass/fail check.

### "No credentials found" in CI

```
Error [AUTH_MISSING_CREDENTIALS]: No authentication credentials found.

  Set GPC_SERVICE_ACCOUNT environment variable or run 'gpc auth login'
```

**Fix:** Ensure the `GPC_SERVICE_ACCOUNT` secret is set in your CI provider and passed as an environment variable to the job.

### "Edit conflict" during release

```
Error [API_EDIT_CONFLICT]: An edit conflict occurred — another edit session is open for this app.

  This usually means another process has an open edit (CI pipeline, Play Console, or another gpc instance).
  Wait a few minutes and retry — GPC will auto-retry once.
  Or discard the stale edit in the Google Play Console.
```

**Fix:** Retry the command. If it persists, ensure no one is making changes in the Play Console web UI while the CI pipeline is running.

### "App not found" on first use

```
Error [API_APP_NOT_FOUND]: This app was not found in your Google Play developer account.

  Verify the package name is correct.
  Ensure the app has been created in the Google Play Console.
  List available apps with: gpc apps list
```

**Fix:** Double-check the package name with `gpc config show`. If the app is new, create it in the Play Console first, then invite the service account.

### "Threshold breach" halting rollout

```
✗ Threshold breached: 0.024 > 0.02
```

The command exits 6. Rates are fractions, so `0.024` is 2.4% and the gate was set with `--threshold 0.02` (2%). A rate threshold of 1 or more can never breach and is rejected up front with `THRESHOLD_INVALID` (exit 2).

**Fix:** Run `gpc vitals crashes --json` to see the daily rows, then halt the rollout with `gpc releases rollout halt --track production`.
