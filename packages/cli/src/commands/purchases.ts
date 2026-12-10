import { resolvePackageName, getClient } from "../resolve.js";
import type { Command } from "commander";
import { Option } from "commander";
import { loadConfig } from "@gpc-cli/config";
import type {
  ConsumptionUsageEvent,
  DeveloperTargetedOffer,
  PlanTransitionDetails,
} from "@gpc-cli/api";

import {
  getProductPurchase,
  getProductPurchaseV2,
  acknowledgeProductPurchase,
  consumeProductPurchase,
  getSubscriptionPurchase,
  cancelSubscriptionPurchase,
  cancelSubscriptionV2,
  normalizeSubscriptionEtag,
  normalizeCancellationType,
  parseSubscriptionExpiry,
  normalizeProductId,
  cancelPlanTransition,
  buildSchedulePlanTransitionRequest,
  schedulePlanTransition,
  deferSubscriptionPurchase,
  deferSubscriptionV2,
  revokeSubscriptionPurchase,
  normalizeOfferId,
  targetSubscriptionOffer,
  untargetSubscriptionOffer,
  listVoidedPurchases,
  refundOrder,
  reviewOrderRefund,
  type RefundReviewPreference,
  GpcError,
  getOrderDetails,
  batchGetOrders,
  formatOutput,
  annotateListResult,
  moreResultsFooter,
  formatMoney,
} from "@gpc-cli/core";
import { isDryRun, printDryRun } from "../dry-run.js";
import { getOutputFormat } from "../format.js";
import { isInteractive, requireOption, requireMoneyConfirm } from "../prompt.js";
import { readJsonFile } from "../json.js";

/** Dry runs and prompts show only the start of a purchase token. */
function shortToken(token: string): string {
  return token.length > 16 ? `${token.slice(0, 16)}...` : token;
}

const ETAG_HELP =
  "Only act if the subscription still has this etag (from 'purchases subscription get --output json')";

export function registerPurchasesCommands(program: Command): void {
  const purchases = program.command("purchases").description("Manage purchases and orders");

  purchases
    .command("get <product-id> <token>")
    .description("Get a product purchase")
    .action(async (productId: string, token: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await getProductPurchase(client, packageName, productId, token);
      if (format !== "json") {
        const r = result as unknown as Record<string, unknown>;
        const row = {
          orderId: r["orderId"] || "-",
          purchaseState: r["purchaseState"] ?? "-",
          consumptionState: r["consumptionState"] ?? "-",
          purchaseTime: r["purchaseTimeMillis"]
            ? new Date(Number(r["purchaseTimeMillis"])).toISOString()
            : "-",
          acknowledged: r["acknowledgementState"] ?? "-",
        };
        console.log(formatOutput(row, format));
      } else {
        console.log(formatOutput(result, format));
      }
    });

  purchases
    .command("acknowledge <product-id> <token>")
    .description("Acknowledge a product purchase")
    .option("--payload <text>", "Developer payload")
    .action(async (productId: string, token: string, options) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases acknowledge",
            action: "acknowledge",
            target: `${productId}/${shortToken(token)}`,
            details: { payload: options.payload },
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      await acknowledgeProductPurchase(client, packageName, productId, token, options.payload);
      console.log(`Purchase acknowledged.`);
    });

  purchases
    .command("consume <product-id> <token>")
    .description("Consume a product purchase")
    .action(async (productId: string, token: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases consume",
            action: "consume",
            target: `${productId}/${shortToken(token)}`,
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      await consumeProductPurchase(client, packageName, productId, token);
      console.log(`Purchase consumed.`);
    });

  // --- Subscription purchases ---
  const sub = purchases.command("subscription").description("Manage subscription purchases");

  sub
    .command("get <token>")
    .description("Get a subscription purchase (v2)")
    .action(async (token: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await getSubscriptionPurchase(client, packageName, token);
      if (format !== "json") {
        const r = result as unknown as Record<string, unknown>;
        const lineItems = r["lineItems"] as Record<string, unknown>[] | undefined;
        const onHold = r["onHoldStateContext"] as Record<string, unknown> | undefined;
        const inGrace = r["inGracePeriodStateContext"] as Record<string, unknown> | undefined;
        const onHoldPending = (
          onHold?.["renewalDeclined"] as Record<string, unknown> | undefined
        )?.["pendingOrderId"] as string | undefined;
        const inGracePending = (
          inGrace?.["renewalDeclined"] as Record<string, unknown> | undefined
        )?.["pendingOrderId"] as string | undefined;
        const targeted = (lineItems ?? []).flatMap(
          (li) => (li["developerTargetedOffers"] as DeveloperTargetedOffer[] | undefined) ?? [],
        );
        const transitions = (result.lineItems ?? []).flatMap((li) => {
          const details = li.autoRenewingPlan?.planTransitionDetails;
          return details ? [describeTransition(details, li.productId)] : [];
        });
        const row: Record<string, unknown> = {
          subscriptionState: r["subscriptionState"] || "-",
          startTime: r["startTime"] || "-",
          expiryTime: r["expiryTime"] || "-",
          linkedPurchaseToken: r["linkedPurchaseToken"] ? "yes" : "no",
          lineItems: lineItems?.length || 0,
          acknowledgement: r["acknowledgementState"] || "-",
          ...(onHoldPending && { onHoldPendingOrderId: onHoldPending }),
          ...(inGracePending && { gracePeriodPendingOrderId: inGracePending }),
          ...(targeted.length > 0 && {
            targetedOffers: targeted
              .map((o) => `${o.offerId ?? "?"} (activated ${o.activateTime ?? "?"})`)
              .join(", "),
          }),
          // Three columns, not one: table cells are cut at 60 characters.
          ...(transitions.length > 0 && {
            planTransition: transitions.map((x) => x.target).join(", "),
          }),
          ...(transitions.some((x) => x.at) && {
            transitionAt: transitions.map((x) => x.at ?? "-").join(", "),
          }),
          ...(transitions.some((x) => x.price) && {
            transitionPrice: transitions.map((x) => x.price ?? "-").join(", "),
          }),
        };
        console.log(formatOutput(row, format));
      } else {
        console.log(formatOutput(result, format));
      }
    });

  sub
    .command("cancel <subscription-id> <token>")
    .description("Cancel a subscription (v1)")
    .action(async (subscriptionId: string, token: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases subscription cancel",
            action: "cancel subscription",
            target: `${subscriptionId}/${shortToken(token)}`,
          },
          format,
          formatOutput,
        );
        return;
      }

      await requireMoneyConfirm(
        `Cancel subscription ${subscriptionId}? This cannot be undone.`,
        program,
        "This changes what the subscriber pays.",
      );

      const client = await getClient(config);

      await cancelSubscriptionPurchase(client, packageName, subscriptionId, token);
      console.log(`Subscription cancelled.`);
    });

  sub
    .command("defer <subscription-id> <token>")
    .description("Defer a subscription expiry (v1)")
    .option(
      "--expiry <timestamp>",
      "New expiry, RFC 3339 with a time zone (e.g. 2026-12-31T23:59:59Z)",
    )
    .action(async (subscriptionId: string, token: string, options) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const format = getOutputFormat(program, config);
      const interactive = isInteractive(program);

      options.expiry = await requireOption(
        "expiry",
        options.expiry,
        {
          message: "New expiry date and time with a time zone (e.g. 2026-12-31T23:59:59Z):",
        },
        interactive,
      );
      parseSubscriptionExpiry(options.expiry);

      if (isDryRun(program)) {
        printDryRun(
          {
            command: "purchases subscription defer",
            action: "defer subscription",
            target: `${subscriptionId}/${shortToken(token)}`,
            details: { expiry: options.expiry },
          },
          format,
          formatOutput,
        );
        return;
      }

      await requireMoneyConfirm(
        `Move the expiry of subscription ${subscriptionId} to ${options.expiry}? The added time is free for the subscriber.`,
        program,
        "This gives the subscriber time without payment.",
      );

      const client = await getClient(config);

      const result = await deferSubscriptionPurchase(
        client,
        packageName,
        subscriptionId,
        token,
        options.expiry,
      );
      console.log(formatOutput(result, format));
    });

  sub
    .command("refund <token>")
    .description("Refund a subscription purchase (use 'orders refund' instead)")
    .action(async () => {
      console.error(
        `The subscriptionsv2 refund endpoint does not exist in the Google Play API.\n\n` +
          `Use one of these instead:\n` +
          `  gpc purchases orders refund <order-id>          Refund via orders API\n` +
          `  gpc purchases subscription revoke <token>       Revoke + refund via v2 API\n`,
      );
      throw new Error("subscriptionsv2 refund is not a valid API endpoint");
    });

  sub
    .command("revoke <token>")
    .description("Revoke a subscription (v2)")
    .option("--refund-type <type>", "Refund type: full, prorated, or item (default: prorated)")
    .option(
      "--product-id <id>",
      "Product ID for item-based refund (required with --refund-type item)",
    )
    .option("--etag <etag>", ETAG_HELP)
    .action(
      async (token: string, opts: { refundType?: string; productId?: string; etag?: string }) => {
        const config = await loadConfig();
        const packageName = resolvePackageName(program.opts()["app"], config);
        const refundType = (opts.refundType ?? "prorated") as "full" | "prorated" | "item";

        if (!["full", "prorated", "item"].includes(refundType)) {
          throw new Error(`Invalid --refund-type "${refundType}". Use: full, prorated, or item`);
        }
        const etag = normalizeSubscriptionEtag(opts.etag);

        if (isDryRun(program)) {
          const format = getOutputFormat(program, config);
          printDryRun(
            {
              command: "purchases subscription revoke",
              action: "revoke subscription",
              target: shortToken(token),
              details: {
                refundType,
                ...(opts.productId && { productId: opts.productId }),
                ...(etag && { etag }),
              },
            },
            format,
            formatOutput,
          );
          return;
        }

        await requireMoneyConfirm(
          `Revoke subscription (${refundType} refund)? This cannot be undone.`,
          program,
        );

        const client = await getClient(config);

        await revokeSubscriptionPurchase(
          client,
          packageName,
          token,
          refundType,
          opts.productId,
          etag,
        );
        console.log(`Subscription revoked (${refundType} refund).`);
      },
    );

  // Per-user retention offers (Nov 2026). Google calls these
  // activate/deactivateOfferTargeting; the CLI names avoid a clash with
  // `subscriptions offers activate`, which changes the offer's own state.
  const targetingCommands = [
    {
      name: "target-offer",
      description: "Target a per-user retention offer at one subscription purchase",
      run: targetSubscriptionOffer,
      verb: "Target",
      done: "targeted at",
      targeted: true,
    },
    {
      name: "untarget-offer",
      description: "Remove a per-user retention offer targeting from one subscription purchase",
      run: untargetSubscriptionOffer,
      verb: "Remove targeting of",
      done: "no longer targeted at",
      targeted: false,
    },
  ] as const;

  for (const t of targetingCommands) {
    sub
      .command(`${t.name} <token>`)
      .description(t.description)
      .requiredOption("--offer <offer-id>", "Offer id (its targeting must be retentionPerUserRule)")
      .action(async (token: string, opts: { offer: string }) => {
        const config = await loadConfig();
        const packageName = resolvePackageName(program.opts()["app"], config);
        const format = getOutputFormat(program, config);
        const offerId = normalizeOfferId(opts.offer);

        if (isDryRun(program)) {
          printDryRun(
            {
              command: `purchases subscription ${t.name}`,
              action: `${t.name} ${offerId}`,
              target: shortToken(token),
              details: { offerId: offerId },
            },
            format,
            formatOutput,
          );
          return;
        }

        await requireMoneyConfirm(
          `${t.verb} offer ${offerId} for this subscription?`,
          program,
          "This changes the price this subscriber is offered.",
        );

        const client = await getClient(config);
        await t.run(client, packageName, token, offerId);

        if (format === "json") {
          console.log(formatOutput({ offerId: offerId, targeted: t.targeted }, format));
        } else {
          console.log(`Offer ${offerId} ${t.done} this subscription.`);
        }
      });
  }

  // --- Voided purchases ---
  purchases
    .command("voided")
    .description("List voided purchases")
    .option("--start-time <time>", "Start time (milliseconds)")
    .option("--end-time <time>", "End time (milliseconds)")
    .option(
      "--type <n>",
      "Purchase type: 0=in-app only (default), 1=in-app + subscriptions",
      parseInt,
    )
    .option("--include-partial-refunds", "Include quantity-based partial refunds")
    .addOption(
      new Option("--max-results <n>", "Maximum results per page").argParser(parseInt).hideHelp(),
    )
    .option("--limit <n>", "Maximum total results", parseInt)
    .option("--next-page <token>", "Resume from page token")
    .action(async (options) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await listVoidedPurchases(client, packageName, {
        startTime: options.startTime,
        endTime: options.endTime,
        type: options.type,
        includeQuantityBasedPartialRefund: options.includePartialRefunds,
        maxResults: options.maxResults,
        limit: options.limit,
        nextPage: options.nextPage,
      });
      if (format !== "json") {
        const purchases = (result as Record<string, unknown>)["voidedPurchases"] as
          Record<string, unknown>[] | undefined;
        if (purchases && purchases.length > 0) {
          const rows = purchases.map((p) => ({
            orderId: p["orderId"] || "-",
            purchaseToken: String(p["purchaseToken"] || "-").slice(0, 16) + "...",
            voidedTime: p["voidedTimeMillis"]
              ? new Date(Number(p["voidedTimeMillis"])).toISOString()
              : "-",
            voidedSource: p["voidedSource"] ?? "-",
            voidedReason: p["voidedReason"] ?? "-",
          }));
          console.log(formatOutput(rows, format));
          const footer = moreResultsFooter(result.nextPageToken);
          if (footer) console.log(footer);
        } else {
          console.log("No voided purchases found.");
        }
      } else {
        console.log(
          formatOutput(
            annotateListResult(result, "voidedPurchases", "No voided purchases found"),
            format,
          ),
        );
      }
    });

  // --- Orders ---
  const orders = purchases.command("orders").description("Manage orders");

  orders
    .command("refund <order-id>")
    .description("Refund an order")
    .option("--revoke", "Revoke the order (remove entitlement)")
    .action(async (orderId: string, options) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);

      await requireMoneyConfirm(`Refund order "${orderId}"?`, program);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases orders refund",
            action: "refund",
            target: orderId,
            details: { revoke: options.revoke },
          },
          format,
          formatOutput,
        );
        return;
      }

      const client = await getClient(config);

      await refundOrder(client, packageName, orderId, {
        revoke: options.revoke,
      });
      console.log(`Order ${orderId} refunded.`);
    });

  orders
    .command("review-refund <order-id>")
    .description("Respond to a chargeback review with a refund preference (24-hour window)")
    .requiredOption(
      "--pending-refund-token <token>",
      "Token from the PendingRefundReviewNotification RTDN",
    )
    .addOption(
      new Option("--preference <preference>", "Refund preference sent to Google Play")
        .choices(["approve", "decline", "neutral"])
        .makeOptionMandatory(),
    )
    .option(
      "--sample-content-provided",
      "A free sample, trial, or functionality info was offered before purchase",
    )
    .option("--no-sample-content-provided", "No free sample, trial, or functionality info")
    .option("--consumption-percent <percent>", "Percentage of the purchase consumed (0-100)")
    .option("--usage-events-file <path>", "JSON file holding an array of consumption usage events")
    .action(
      async (
        orderId: string,
        options: {
          pendingRefundToken: string;
          preference: RefundReviewPreference;
          sampleContentProvided?: boolean;
          consumptionPercent?: string;
          usageEventsFile?: string;
        },
      ) => {
        const config = await loadConfig();
        const packageName = resolvePackageName(program.opts()["app"], config);
        const format = getOutputFormat(program, config);

        // Commander leaves this undefined when neither the positive nor the
        // negative flag is passed; Google Play requires an explicit answer.
        if (options.sampleContentProvided === undefined) {
          throw new GpcError(
            "sampleContentProvided is required",
            "ORDER_REVIEW_REFUND_INVALID",
            2,
            "Pass --sample-content-provided or --no-sample-content-provided",
          );
        }

        let consumptionPercentageMilliunits: number | undefined;
        // An empty or whitespace-only value means "not provided": Number("")
        // is 0, and sending 0 would claim "0% consumed" as chargeback evidence.
        const rawPercent = options.consumptionPercent?.trim();
        if (rawPercent) {
          // Number() accepts "0x10", "1e1" and "Infinity"; only plain decimals
          // are a percentage a reviewer would recognise.
          const percent = /^\d+(\.\d+)?$/.test(rawPercent) ? Number(rawPercent) : Number.NaN;
          if (!Number.isFinite(percent) || percent > 100) {
            throw new GpcError(
              `Invalid --consumption-percent "${options.consumptionPercent}"`,
              "ORDER_REVIEW_REFUND_INVALID",
              2,
              "Use a plain decimal number between 0 and 100 (for example 45.2)",
            );
          }
          consumptionPercentageMilliunits = Math.round(percent * 1000);
        }

        let consumptionUsageEvents: ConsumptionUsageEvent[] | undefined;
        if (options.usageEventsFile) {
          const parsed = await readJsonFile(options.usageEventsFile);
          if (!Array.isArray(parsed)) {
            throw new GpcError(
              `${options.usageEventsFile} must contain a JSON array of consumption usage events`,
              "ORDER_REVIEW_REFUND_INVALID",
              2,
              'Use a file like [{ "consumptionTime": "2026-08-30T10:15:00Z" }]',
            );
          }
          if (
            parsed.some(
              (event) => typeof event !== "object" || event === null || Array.isArray(event),
            )
          ) {
            throw new GpcError(
              `${options.usageEventsFile} must contain only consumption usage event objects`,
              "ORDER_REVIEW_REFUND_INVALID",
              2,
              'Every array entry must be an object, for example [{ "consumptionTime": "2026-08-30T10:15:00Z" }]',
            );
          }
          consumptionUsageEvents = parsed as ConsumptionUsageEvent[];
        }

        await requireMoneyConfirm(
          `Submit a "${options.preference}" refund preference for order "${orderId}"?`,
          program,
        );

        if (isDryRun(program)) {
          printDryRun(
            {
              command: "purchases orders review-refund",
              action: "review-refund",
              target: orderId,
              details: {
                preference: options.preference,
                sampleContentProvided: options.sampleContentProvided,
                consumptionPercentageMilliunits,
                consumptionUsageEvents: consumptionUsageEvents?.length ?? 0,
              },
            },
            format,
            formatOutput,
          );
          return;
        }

        const client = await getClient(config);

        const result = await reviewOrderRefund(client, packageName, orderId, {
          pendingRefundToken: options.pendingRefundToken,
          preference: options.preference,
          sampleContentProvided: options.sampleContentProvided,
          consumptionPercentageMilliunits,
          consumptionUsageEvents,
        });

        if (format === "json") {
          console.log(formatOutput(result, format));
        } else {
          console.log(
            `Refund review submitted for order ${orderId} (preference: ${options.preference}).`,
          );
        }
      },
    );

  orders
    .command("get <order-id>")
    .description("Get order details")
    .action(async (orderId: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await getOrderDetails(client, packageName, orderId);
      if (format !== "json") {
        const row = {
          orderId: result.orderId,
          state: result.state,
          purchaseToken: result.purchaseToken ? result.purchaseToken.slice(0, 16) + "..." : "-",
          createTime: result.createTime || "-",
          total: result.total
            ? `${formatMoney(result.total.units, result.total.nanos, result.total.currencyCode)} ${result.total.currencyCode}`
            : "-",
          lineItems: result.lineItems?.length || 0,
        };
        console.log(formatOutput(row, format));
      } else {
        console.log(formatOutput(result, format));
      }
    });

  orders
    .command("batch-get")
    .description("Get multiple orders at once")
    .requiredOption("--ids <order-ids>", "Comma-separated order IDs (max 1000)")
    .action(async (options: { ids: string }) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const orderIds = options.ids
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);

      const result = await batchGetOrders(client, packageName, orderIds);
      if (format !== "json") {
        if (result.length === 0) {
          console.log("No orders found.");
        } else {
          const rows = result.map((o) => ({
            orderId: o.orderId,
            state: o.state,
            createTime: o.createTime || "-",
            lineItems: o.lineItems?.length || 0,
          }));
          console.log(formatOutput(rows, format));
        }
      } else {
        console.log(formatOutput(result, format));
      }
    });

  // --- Product purchases V2 (Jun 2025) ---
  const product = purchases.command("product").description("Product purchase operations");

  product
    .command("get-v2 <token>")
    .description("Get product purchase details (v2 — supports multi-offer OTPs)")
    .action(async (token: string) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const client = await getClient(config);
      const format = getOutputFormat(program, config);

      const result = await getProductPurchaseV2(client, packageName, token);
      if (format !== "json") {
        const row = {
          orderId: result.orderId || "-",
          state: result.purchaseStateContext?.purchaseState || "-",
          regionCode: result.regionCode || "-",
          completionTime: result.purchaseCompletionTime || "-",
          acknowledgement: result.acknowledgementState || "-",
          lineItems: result.productLineItem?.length || 0,
        };
        console.log(formatOutput(row, format));
      } else {
        console.log(formatOutput(result, format));
      }
    });

  // --- Subscription V2 cancel/defer (Sep 2025 / Jan 2026) ---
  // Added to existing `sub` group alongside v1 cancel/defer

  sub
    .command("cancel-v2 <token>")
    .description("Cancel a subscription (v2 -- supports cancellation types)")
    .option(
      "--type <cancellationType>",
      "USER_REQUESTED_STOP_RENEWALS (default) or DEVELOPER_REQUESTED_STOP_PAYMENTS",
    )
    .option("--etag <etag>", ETAG_HELP)
    .action(async (token: string, options: { type?: string; etag?: string }) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const etag = normalizeSubscriptionEtag(options.etag);
      const cancellationType = normalizeCancellationType(options.type);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases subscription cancel-v2",
            action: "cancel",
            target: shortToken(token),
            details: { cancellationType, ...(etag && { etag }) },
          },
          format,
          formatOutput,
        );
        return;
      }

      await requireMoneyConfirm(
        `Cancel subscription (token: ${shortToken(token)})? This cannot be undone.`,
        program,
        "This changes what the subscriber pays.",
      );

      const client = await getClient(config);

      await cancelSubscriptionV2(client, packageName, token, cancellationType, etag);
      console.log("Subscription cancelled.");
    });

  sub
    .command("cancel-transition <token>")
    .description(
      "Cancel a tentative move to another base plan before Google Play creates the renewal order. The subscriber stays on the current plan (experimental)",
    )
    .requiredOption("--product-id <id>", "Subscription product of this purchase")
    .option("--etag <etag>", ETAG_HELP)
    .action(async (token: string, options: { productId: string; etag?: string }) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);
      const format = getOutputFormat(program, config);
      const productId = normalizeProductId(options.productId);
      const etag = normalizeSubscriptionEtag(options.etag);

      if (isDryRun(program)) {
        printDryRun(
          {
            command: "purchases subscription cancel-transition",
            action: "cancel plan transition",
            target: shortToken(token),
            details: { productId, ...(etag && { etag }) },
          },
          format,
          formatOutput,
        );
        return;
      }

      await requireMoneyConfirm(
        `Cancel the pending plan change for this subscription (product ${productId})? The subscriber stays on the current plan.`,
        program,
        "This changes what the subscriber pays.",
      );

      const client = await getClient(config);
      await cancelPlanTransition(client, packageName, token, productId, etag);

      if (format === "json") {
        console.log(formatOutput({ productId, cancelled: true }, format));
      } else {
        console.log("Pending plan change cancelled. The subscriber stays on the current plan.");
      }
    });

  sub
    .command("schedule-transition <token>")
    .description(
      "Schedule a move to the base plan's transition target (for example student to standard) at the first renewal on or after a time (experimental)",
    )
    .requiredOption("--product-id <id>", "Subscription product of this purchase")
    .option(
      "--mode <mode>",
      "Required: tentative (can be cancelled) or definite (can never be cancelled)",
    )
    .option(
      "--effective-after <time>",
      "Earliest switch time, RFC 3339 with a zone (30 to 397 days ahead)",
    )
    .option("--in-days <n>", "Earliest switch time as whole days from now (30 to 397)")
    .option("--etag <etag>", ETAG_HELP)
    .action(
      async (
        token: string,
        options: {
          productId: string;
          mode?: string;
          effectiveAfter?: string;
          inDays?: string;
          etag?: string;
        },
      ) => {
        const config = await loadConfig();
        const packageName = resolvePackageName(program.opts()["app"], config);
        const format = getOutputFormat(program, config);
        // Checks everything that needs no request, before a dry run or a prompt.
        const request = buildSchedulePlanTransitionRequest({ ...options, mode: options.mode });
        const mode = request.definiteTransition ? "definite" : "tentative";

        if (isDryRun(program)) {
          printDryRun(
            {
              command: "purchases subscription schedule-transition",
              action: "schedule plan transition",
              target: shortToken(token),
              details: {
                productId: request.productId,
                mode,
                earliestTransitionEffectiveTime: request.earliestTransitionEffectiveTime,
                ...(request.etag && { etag: request.etag }),
              },
            },
            format,
            formatOutput,
          );
          return;
        }

        await requireMoneyConfirm(
          `Schedule a ${mode} move to the base plan's transition target for this subscription (product ${request.productId}), at the first renewal on or after ${request.earliestTransitionEffectiveTime}? ${
            mode === "definite"
              ? "A definite transition can never be cancelled."
              : "You can cancel it until Google Play creates the renewal order, 24 to 48 hours before the switch (up to 5 days in some regions)."
          }`,
          program,
          "This changes what the subscriber pays.",
        );

        const client = await getClient(config);
        // The confirmed request is sent as is, so the time cannot drift while the prompt waits.
        const result = await schedulePlanTransition(client, packageName, token, request);
        const details = result.planTransitionDetails;

        if (format === "json") {
          console.log(
            formatOutput(
              {
                productId: result.request.productId,
                mode,
                earliestTransitionEffectiveTime: result.request.earliestTransitionEffectiveTime,
                planTransitionDetails: details,
              },
              format,
            ),
          );
          return;
        }
        const target = [details?.productId, details?.basePlanId].filter(Boolean).join("/");
        const state = details?.transitionInfo?.transitionState;
        const expected = details?.transitionInfo?.expectedTransitionTime;
        console.log(
          `${mode === "definite" ? "Definite" : "Tentative"} transition ${state ?? "scheduled"}${target ? ` to ${target}` : ""}${
            expected
              ? `, expected at ${expected} (the first renewal on or after ${result.request.earliestTransitionEffectiveTime})`
              : ""
          }. Google Play sends RTDN 21 now and emails the subscriber 30 days before the switch.`,
        );
      },
    );

  sub
    .command("defer-v2 <token>")
    .description("Defer a subscription renewal (v2 -- supports add-on subscriptions)")
    .requiredOption("--duration <seconds>", "Duration to defer by (e.g. '2592000s' for 30 days)")
    .option("--etag <etag>", "Subscription etag (fetched automatically if omitted)")
    .action(async (token: string, options: { duration: string; etag?: string }) => {
      const config = await loadConfig();
      const packageName = resolvePackageName(program.opts()["app"], config);

      if (isDryRun(program)) {
        const format = getOutputFormat(program, config);
        printDryRun(
          {
            command: "purchases subscription defer-v2",
            action: "defer",
            target: shortToken(token),
            details: { deferDuration: options.duration },
          },
          format,
          formatOutput,
        );
        return;
      }

      await requireMoneyConfirm(
        `Defer subscription renewal by ${options.duration}? The added time is free for the subscriber.`,
        program,
        "This gives the subscriber time without payment.",
      );

      const client = await getClient(config);

      const result = await deferSubscriptionV2(
        client,
        packageName,
        token,
        options.duration,
        options.etag,
      );
      for (const item of result.itemExpiryTimeDetails) {
        console.log(`${item.productId}: new expiry ${item.expiryTime}`);
      }
    });
}

/**
 * One planTransition row entry. Google reports a base plan's transition target
 * even before anything is scheduled (no transitionInfo); that reads as
 * "target ... (not scheduled)". The product is named only when it differs
 * from the purchase's own.
 */
function describeTransition(
  t: PlanTransitionDetails,
  sourceProductId?: string,
): { target: string; at?: string; price?: string } {
  const name = t.offerId ?? t.basePlanId ?? "?";
  const target = t.productId && t.productId !== sourceProductId ? `${t.productId}/${name}` : name;
  const info = t.transitionInfo;
  if (!info) return { target: `target ${target} (not scheduled)` };
  const price = info.price?.currencyCode
    ? `${formatMoney(info.price.units, info.price.nanos, info.price.currencyCode)} ${info.price.currencyCode}`
    : undefined;
  return {
    target: `${info.transitionState ?? "-"} ${target}`,
    ...(info.expectedTransitionTime && { at: info.expectedTransitionTime }),
    ...(price && { price }),
  };
}
