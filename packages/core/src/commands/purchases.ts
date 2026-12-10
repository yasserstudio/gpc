import type {
  PlayApiClient,
  ProductPurchase,
  ProductPurchaseV2,
  SubscriptionPurchaseV2,
  SubscriptionDeferResponse,
  SubscriptionsV2DeferResponse,
  RevokeSubscriptionV2Request,
  CancellationType,
  Order,
  ConsumptionUsageEvent,
  RefundPreference,
  PlanTransitionDetails,
  SchedulePlanTransitionRequest,
} from "@gpc-cli/api";
import { PlayApiError } from "@gpc-cli/api";
import { googleErrorText } from "../utils/google-error.js";
import { validatePackageName } from "../utils/validation.js";
import { GpcError } from "../errors.js";
import { parseRfc3339 } from "../utils/rfc3339.js";

export async function getProductPurchase(
  client: PlayApiClient,
  packageName: string,
  productId: string,
  token: string,
): Promise<ProductPurchase> {
  validatePackageName(packageName);
  return client.purchases.getProduct(packageName, productId, token);
}

export async function acknowledgeProductPurchase(
  client: PlayApiClient,
  packageName: string,
  productId: string,
  token: string,
  payload?: string,
): Promise<void> {
  validatePackageName(packageName);
  const body = payload ? { developerPayload: payload } : undefined;
  return client.purchases.acknowledgeProduct(packageName, productId, token, body);
}

export async function consumeProductPurchase(
  client: PlayApiClient,
  packageName: string,
  productId: string,
  token: string,
): Promise<void> {
  validatePackageName(packageName);
  return client.purchases.consumeProduct(packageName, productId, token);
}

export async function getSubscriptionPurchase(
  client: PlayApiClient,
  packageName: string,
  token: string,
): Promise<SubscriptionPurchaseV2> {
  validatePackageName(packageName);
  return client.purchases.getSubscriptionV2(packageName, token);
}

export async function cancelSubscriptionPurchase(
  client: PlayApiClient,
  packageName: string,
  subscriptionId: string,
  token: string,
): Promise<void> {
  validatePackageName(packageName);
  return client.purchases.cancelSubscription(packageName, subscriptionId, token);
}

/**
 * Parse a v1 defer expiry (RFC 3339 with a time zone). Exported so the CLI
 * checks it before a dry run or a confirmation prompt too.
 */
export function parseSubscriptionExpiry(desiredExpiry: string): Date {
  const desired = parseRfc3339(desiredExpiry);
  if (!desired) {
    throw new GpcError(
      `Expiry "${desiredExpiry}" is not a valid date and time with a time zone.`,
      "SUBSCRIPTION_EXPIRY_INVALID",
      2,
      "Use a full RFC 3339 timestamp, for example --expiry 2026-12-31T23:59:59Z.",
    );
  }
  return desired;
}

export async function deferSubscriptionPurchase(
  client: PlayApiClient,
  packageName: string,
  subscriptionId: string,
  token: string,
  desiredExpiry: string,
): Promise<SubscriptionDeferResponse> {
  validatePackageName(packageName);
  const desired = parseSubscriptionExpiry(desiredExpiry);
  // v1 get shuts down Aug 31 2027, a year before v1 defer (Aug 31 2028), so the
  // current expiry comes from the v2 line item for this subscription.
  const sub = await client.purchases.getSubscriptionV2(packageName, token);
  const item = sub.lineItems?.find((li) => li.productId === subscriptionId);
  if (!item) {
    throw new GpcError(
      `This purchase token has no subscription "${subscriptionId}".`,
      "SUBSCRIPTION_LINE_ITEM_NOT_FOUND",
      2,
      `Check the subscription ID. To see the IDs on this token, run gpc purchases subscription get <token> --output json and read lineItems[].productId.`,
    );
  }
  const expiryMs = item.expiryTime ? Date.parse(item.expiryTime) : NaN;
  if (Number.isNaN(expiryMs)) {
    throw new GpcError(
      `Google returned no expiry date for subscription "${subscriptionId}" on this purchase token.`,
      "SUBSCRIPTION_EXPIRY_UNKNOWN",
      4,
      `Check the subscription state with gpc purchases subscription get <token>. To defer without the current expiry, use gpc purchases subscription defer-v2.`,
    );
  }
  return client.purchases.deferSubscription(packageName, subscriptionId, token, {
    deferralInfo: {
      expectedExpiryTimeMillis: String(expiryMs),
      desiredExpiryTimeMillis: String(desired.getTime()),
    },
  });
}

export type RevocationRefundType = "full" | "prorated" | "item";

export async function revokeSubscriptionPurchase(
  client: PlayApiClient,
  packageName: string,
  token: string,
  refundType: RevocationRefundType = "prorated",
  productId?: string,
  etag?: string,
): Promise<void> {
  validatePackageName(packageName);
  const checkedEtag = normalizeSubscriptionEtag(etag);
  let body: RevokeSubscriptionV2Request;
  if (refundType === "item") {
    if (!productId) {
      throw new GpcError(
        "productId is required for item-based refund",
        "REVOKE_MISSING_PRODUCT_ID",
        2,
        "Pass --product-id when using --refund-type item",
      );
    }
    body = { revocationContext: { itemBasedRefund: { productId } } };
  } else if (refundType === "full") {
    body = { revocationContext: { fullRefund: {} } };
  } else {
    body = { revocationContext: { proratedRefund: {} } };
  }
  const request: RevokeSubscriptionV2Request = {
    revocationContext: { ...body.revocationContext, ...(checkedEtag && { etag: checkedEtag }) },
  };
  return withEtagGuard(checkedEtag, () =>
    client.purchases.revokeSubscriptionV2(packageName, token, request),
  );
}

// refundSubscriptionV2 removed: endpoint does not exist in official API.
// Use orders.refund (gpc purchases orders refund <order-id>) instead.

import type { VoidedPurchase } from "@gpc-cli/api";
import { paginateAll } from "@gpc-cli/api";

export interface ListVoidedOptions {
  startTime?: string;
  endTime?: string;
  type?: number;
  includeQuantityBasedPartialRefund?: boolean;
  maxResults?: number;
  limit?: number;
  nextPage?: string;
}

export async function listVoidedPurchases(
  client: PlayApiClient,
  packageName: string,
  options?: ListVoidedOptions,
): Promise<{ voidedPurchases: VoidedPurchase[]; nextPageToken?: string }> {
  validatePackageName(packageName);
  if (options?.limit || options?.nextPage) {
    const result = await paginateAll<VoidedPurchase>(
      async (pageToken) => {
        const resp = await client.purchases.listVoided(packageName, {
          startTime: options?.startTime,
          endTime: options?.endTime,
          type: options?.type,
          includeQuantityBasedPartialRefund: options?.includeQuantityBasedPartialRefund,
          maxResults: options?.maxResults,
          token: pageToken,
        });
        return {
          items: resp.voidedPurchases || [],
          nextPageToken: resp.tokenPagination?.nextPageToken,
        };
      },
      { limit: options.limit, startPageToken: options.nextPage },
    );
    return { voidedPurchases: result.items, nextPageToken: result.nextPageToken };
  }
  // Default (single-page) path: normalize the token to the top level so callers
  // and the CLI envelope surface it consistently with the paginated path.
  const resp = await client.purchases.listVoided(packageName, options);
  return {
    voidedPurchases: resp.voidedPurchases || [],
    nextPageToken: resp.tokenPagination?.nextPageToken,
  };
}

export async function refundOrder(
  client: PlayApiClient,
  packageName: string,
  orderId: string,
  options?: { revoke?: boolean },
): Promise<void> {
  validatePackageName(packageName);
  return client.orders.refund(packageName, orderId, options);
}

// --- Orders API (May 2025) ---

export async function getOrderDetails(
  client: PlayApiClient,
  packageName: string,
  orderId: string,
): Promise<Order> {
  validatePackageName(packageName);
  return client.orders.get(packageName, orderId);
}

export async function batchGetOrders(
  client: PlayApiClient,
  packageName: string,
  orderIds: string[],
): Promise<Order[]> {
  validatePackageName(packageName);
  if (orderIds.length === 0) {
    throw new GpcError(
      "No order IDs provided",
      "ORDERS_BATCH_EMPTY",
      2,
      "Pass at least one order ID with --ids",
    );
  }
  if (orderIds.length > 1000) {
    throw new GpcError(
      `Too many order IDs (${orderIds.length}). Maximum is 1000.`,
      "ORDERS_BATCH_LIMIT",
      2,
      "Split into multiple requests of 1000 or fewer",
    );
  }
  return client.orders.batchGet(packageName, orderIds);
}

// --- ProductPurchaseV2 (Jun 2025) ---

export async function getProductPurchaseV2(
  client: PlayApiClient,
  packageName: string,
  token: string,
): Promise<ProductPurchaseV2> {
  validatePackageName(packageName);
  return client.purchases.getProductV2(packageName, token);
}

// --- SubscriptionsV2 cancel/defer (Sep 2025 / Jan 2026) ---

const CANCELLATION_TYPES = [
  "USER_REQUESTED_STOP_RENEWALS",
  "DEVELOPER_REQUESTED_STOP_PAYMENTS",
] as const;

/**
 * Check a cancel-v2 cancellation type. Leaving it out means
 * USER_REQUESTED_STOP_RENEWALS; a blank value (an empty CI variable) is
 * rejected. Exported so the CLI checks it before a dry run too.
 */
export function normalizeCancellationType(cancellationType: string | undefined): CancellationType {
  if (cancellationType === undefined) return "USER_REQUESTED_STOP_RENEWALS";
  if (!(CANCELLATION_TYPES as readonly string[]).includes(cancellationType)) {
    throw new GpcError(
      `Cancellation type "${cancellationType}" is not one Google accepts.`,
      "CANCELLATION_TYPE_INVALID",
      2,
      `Use one of: ${CANCELLATION_TYPES.join(", ")}. Leave out --type to stop renewals only.`,
    );
  }
  return cancellationType as CancellationType;
}

export async function cancelSubscriptionV2(
  client: PlayApiClient,
  packageName: string,
  token: string,
  cancellationType: string = "USER_REQUESTED_STOP_RENEWALS",
  etag?: string,
): Promise<void> {
  validatePackageName(packageName);
  const checkedType = normalizeCancellationType(cancellationType);
  const checkedEtag = normalizeSubscriptionEtag(etag);
  return withEtagGuard(checkedEtag, () =>
    client.purchases.cancelSubscriptionV2(packageName, token, {
      cancellationContext: {
        cancellationType: checkedType,
        ...(checkedEtag && { etag: checkedEtag }),
      },
    }),
  );
}

// --- Plan transitions (Google guide, Dec 8 2026) ---

/**
 * Trim and require a subscription product id. Exported so the CLI checks it
 * before a dry run too.
 */
export function normalizeProductId(productId: string): string {
  const id = productId.trim();
  if (!id) {
    throw new GpcError(
      "A subscription product id is required.",
      "PRODUCT_ID_REQUIRED",
      2,
      "Pass --product-id <id>: the subscription product of this purchase, as shown by gpc purchases subscription get <token>.",
    );
  }
  return id;
}

/**
 * Cancel a tentative plan transition that has not taken effect: a scheduled
 * move to the transition target base plan (`BasePlan.transitionTargetConfig`).
 * Definite transitions cannot be cancelled, and a tentative one only until
 * Google Play creates the renewal order (24 to 48 hours before). Google
 * documents only the stale-etag response (400 FAILED_PRECONDITION); anything
 * else passes through with Google's message. TODO(T11): record real responses.
 */
export async function cancelPlanTransition(
  client: PlayApiClient,
  packageName: string,
  token: string,
  productId: string,
  etag?: string,
): Promise<void> {
  validatePackageName(packageName);
  const id = normalizeProductId(productId);
  const checkedEtag = normalizeSubscriptionEtag(etag);
  await withTransitionGuard(checkedEtag, () =>
    client.purchases.cancelPlanTransition(packageName, token, {
      productId: id,
      ...(checkedEtag && { etag: checkedEtag }),
    }),
  );
}

const TRANSITION_CANCEL_WINDOW =
  "until Google Play creates the renewal order, 24 to 48 hours before the switch (up to 5 days in some regions)";

/**
 * Google answers 400 FAILED_PRECONDITION for a stale etag, and documents no
 * other error for these methods. The same status can also mean the transition
 * can no longer change (definite, or the renewal order exists), so the code
 * names both causes rather than guessing. TODO(T11): split once real
 * responses are recorded.
 */
async function withTransitionGuard<T>(
  etag: string | undefined,
  call: () => Promise<T>,
): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!(error instanceof PlayApiError)) throw error;
    const googleText = googleErrorText(error);
    if (error.statusCode === 400 && /\bFAILED_PRECONDITION\b/.test(googleText)) {
      throw new PlayApiError(
        "Google refused the plan transition change: the subscription is not in the state this request expects.",
        "TRANSITION_PRECONDITION_FAILED",
        error.statusCode,
        `${etag ? "The etag you passed may be stale: read the current one with gpc purchases subscription get <token> --output json, check the state, then retry. " : ""}A definite transition can never be cancelled, and a tentative one only ${TRANSITION_CANCEL_WINDOW}.`,
        googleText,
      );
    }
    if (etag && isEtagMismatch(error.statusCode, googleText)) {
      throw new PlayApiError(
        "Google rejected this request: the subscription no longer matches the etag you passed.",
        "SUBSCRIPTION_ETAG_MISMATCH",
        error.statusCode,
        "Re-run gpc purchases subscription get <token> and check its state before retrying with the current etag. If an earlier attempt timed out, it may already have been applied.",
        googleText,
      );
    }
    throw error;
  }
}

const DAY_MS = 86_400_000;
/** Google: at least 30 and at most 397 days after the request arrives. */
const TRANSITION_MIN_DAYS = 30;
const TRANSITION_MAX_DAYS = 397;
/** --in-days edges are pulled this far inside the window, to survive request latency. */
const TRANSITION_EDGE_MARGIN_MS = 5 * 60_000;

export type PlanTransitionMode = "tentative" | "definite";

export interface PlanTransitionScheduleInput {
  /** The subscription product on the purchase (lineItems[].productId). */
  productId: string;
  /** Required: tentative (can be cancelled) or definite (cannot). No default. */
  mode: string | undefined;
  /** RFC 3339 with a zone. Exactly one of effectiveAfter or inDays. */
  effectiveAfter?: string;
  /** Whole days from now, 30 to 397. */
  inDays?: string | number;
  /** Sent as given; never filled in from GPC's own read. */
  etag?: string;
}

export interface PlanTransitionScheduleResult {
  /** The request body GPC sent. */
  request: SchedulePlanTransitionRequest;
  /** Google's response: the target plan and, once scheduled, transitionInfo. */
  planTransitionDetails?: PlanTransitionDetails;
}

function transitionTimeError(code: string, message: string, suggestion: string): GpcError {
  return new GpcError(message, code, 2, suggestion);
}

const TRANSITION_TIME_HINT =
  "Pass --effective-after <RFC 3339 time, e.g. 2027-09-01T00:00:00Z> or --in-days <30-397>.";

function resolveEarliestTransitionTime(input: PlanTransitionScheduleInput, now: number): string {
  const hasTime = input.effectiveAfter !== undefined;
  const hasDays = input.inDays !== undefined;
  if (!hasTime && !hasDays) {
    throw transitionTimeError(
      "TRANSITION_TIME_REQUIRED",
      "A transition time is required.",
      TRANSITION_TIME_HINT,
    );
  }
  if (hasTime && hasDays) {
    throw transitionTimeError(
      "TRANSITION_TIME_CONFLICT",
      "Pass only one of --effective-after or --in-days.",
      TRANSITION_TIME_HINT,
    );
  }
  const min = now + TRANSITION_MIN_DAYS * DAY_MS;
  const max = now + TRANSITION_MAX_DAYS * DAY_MS;
  const range = `Google requires ${TRANSITION_MIN_DAYS} to ${TRANSITION_MAX_DAYS} days ahead: between ${new Date(min).toISOString()} and ${new Date(max).toISOString()}.`;

  if (hasDays) {
    const raw = String(input.inDays).trim();
    if (!/^\d+$/.test(raw)) {
      throw transitionTimeError(
        "TRANSITION_TIME_INVALID",
        `--in-days "${input.inDays}" is not a whole number of days.`,
        `Use a whole number from ${TRANSITION_MIN_DAYS} to ${TRANSITION_MAX_DAYS}, for example --in-days 365.`,
      );
    }
    const days = Number(raw);
    if (days < TRANSITION_MIN_DAYS || days > TRANSITION_MAX_DAYS) {
      throw transitionTimeError(
        "TRANSITION_TIME_OUT_OF_RANGE",
        `--in-days ${days} gives ${new Date(now + days * DAY_MS).toISOString()}, outside Google's window.`,
        range,
      );
    }
    const at = Math.min(
      Math.max(now + days * DAY_MS, min + TRANSITION_EDGE_MARGIN_MS),
      max - TRANSITION_EDGE_MARGIN_MS,
    );
    return new Date(at).toISOString();
  }

  const parsed = parseRfc3339(String(input.effectiveAfter));
  if (!parsed) {
    throw transitionTimeError(
      "TRANSITION_TIME_INVALID",
      `--effective-after "${input.effectiveAfter}" is not a valid date and time with a time zone.`,
      "Use a full RFC 3339 timestamp, for example --effective-after 2027-09-01T00:00:00Z.",
    );
  }
  if (parsed.getTime() < min || parsed.getTime() > max) {
    throw transitionTimeError(
      "TRANSITION_TIME_OUT_OF_RANGE",
      `--effective-after ${parsed.toISOString()} is outside Google's window.`,
      range,
    );
  }
  return parsed.toISOString();
}

function normalizeTransitionMode(mode: string | undefined): PlanTransitionMode {
  const value = mode?.trim().toLowerCase();
  if (value === "tentative" || value === "definite") return value;
  const missing = mode === undefined || !mode.trim();
  throw new GpcError(
    missing
      ? "A transition mode is required."
      : `Transition mode "${mode}" is not tentative or definite.`,
    missing ? "TRANSITION_MODE_REQUIRED" : "TRANSITION_MODE_INVALID",
    2,
    `Pass --mode tentative (you can cancel it ${TRANSITION_CANCEL_WINDOW}) or --mode definite (it can never be cancelled).`,
  );
}

/**
 * Check the input and build the schedulePlanTransition body, with no request.
 * Exported so the CLI checks it before a dry run or a confirmation prompt.
 */
export function buildSchedulePlanTransitionRequest(
  input: PlanTransitionScheduleInput,
  now: number = Date.now(),
): SchedulePlanTransitionRequest {
  const productId = normalizeProductId(input.productId);
  const mode = normalizeTransitionMode(input.mode);
  const earliestTransitionEffectiveTime = resolveEarliestTransitionTime(input, now);
  const etag = normalizeSubscriptionEtag(input.etag);
  return {
    productId,
    earliestTransitionEffectiveTime,
    ...(mode === "tentative" ? { tentativeTransition: {} } : { definiteTransition: {} }),
    ...(etag && { etag }),
  };
}

/**
 * Schedule a move to the base plan's transition target. Takes the request
 * built by buildSchedulePlanTransitionRequest, so the time sent is the time the
 * caller confirmed; it is checked again here. Reads the purchase first so the
 * cases Google rejects without a documented error get a clear one: the product
 * is not on the purchase, its base plan has no transition target, a transition
 * is already scheduled or in progress, or the purchase already transitioned
 * (Google allows one per purchase).
 */
export async function schedulePlanTransition(
  client: PlayApiClient,
  packageName: string,
  token: string,
  request: SchedulePlanTransitionRequest,
): Promise<PlanTransitionScheduleResult> {
  validatePackageName(packageName);
  const checked = recheckScheduleRequest(request);
  const sub = await client.purchases.getSubscriptionV2(packageName, token);
  assertTransitionCanBeScheduled(sub, checked.productId);

  const response = await withTransitionGuard(checked.etag, () =>
    client.purchases.schedulePlanTransition(packageName, token, checked),
  );
  return { request: checked, planTransitionDetails: response.planTransitionDetails };
}

function recheckScheduleRequest(
  request: SchedulePlanTransitionRequest,
): SchedulePlanTransitionRequest {
  const tentative = request.tentativeTransition !== undefined;
  const definite = request.definiteTransition !== undefined;
  return buildSchedulePlanTransitionRequest({
    productId: request.productId,
    // Both or neither set: an invalid mode, reported as such.
    mode:
      tentative === definite
        ? tentative
          ? "both"
          : undefined
        : tentative
          ? "tentative"
          : "definite",
    effectiveAfter: request.earliestTransitionEffectiveTime,
    etag: request.etag,
  });
}

function assertTransitionCanBeScheduled(sub: SubscriptionPurchaseV2, productId: string): void {
  const item = sub.lineItems?.find((li) => li.productId === productId);
  if (!item) {
    throw new GpcError(
      `This purchase token has no subscription "${productId}".`,
      "SUBSCRIPTION_LINE_ITEM_NOT_FOUND",
      2,
      "Check --product-id. To see the IDs on this token, run gpc purchases subscription get <token> --output json and read lineItems[].productId.",
    );
  }
  const details = item.autoRenewingPlan?.planTransitionDetails;
  if (!details) {
    throw new GpcError(
      `Subscription "${productId}" on this purchase has no transition target, so there is nothing to schedule.`,
      "TRANSITION_TARGET_MISSING",
      4,
      "A base plan's transition target (transitionTargetConfig) applies only to purchases made after it was set, so this subscriber cannot be moved; setting it now covers new purchases. Prepaid plans cannot transition.",
    );
  }
  const state = details.transitionInfo?.transitionState;
  const target = [details.productId, details.basePlanId].filter(Boolean).join("/");
  if (state === "SCHEDULED" || state === "IN_PROGRESS") {
    const when = details.transitionInfo?.expectedTransitionTime;
    throw new GpcError(
      `A transition to ${target || "the target plan"} is already ${state === "SCHEDULED" ? "scheduled" : "in progress"}${when ? ` for ${when}` : ""}.`,
      "TRANSITION_ALREADY_SCHEDULED",
      4,
      "A purchase can have one transition at a time. To change the date of a tentative transition, run gpc purchases subscription cancel-transition first, then schedule again.",
    );
  }
  if (state === "COMPLETED") {
    throw new GpcError(
      `This purchase already transitioned${target ? ` to ${target}` : ""}.`,
      "TRANSITION_ALREADY_COMPLETED",
      4,
      "Google allows one plan transition per purchase.",
    );
  }
}

// --- Etag guard (cancel/revoke, Nov 2026) ---
// Google: "If provided, the cancellation [revocation] will only proceed if it
// matches the current server state." Google documents no status or message for
// a mismatch, so the remap applies only when an etag was sent (see
// isEtagMismatch); anything else passes through. TODO(T11): replace the guess
// with the real response from the live smoke.

/**
 * Trim an optional etag. A blank one is refused: dropping it would silently
 * remove the guard. Exported so the CLI checks it before a dry run too.
 */
export function normalizeSubscriptionEtag(etag: string | undefined): string | undefined {
  if (etag === undefined) return undefined;
  const trimmed = etag.trim();
  if (!trimmed) {
    throw new GpcError(
      "The --etag value is blank.",
      "SUBSCRIPTION_ETAG_BLANK",
      2,
      "Pass the etag from: gpc purchases subscription get <token> --output json (field: etag), or omit --etag to act without the guard.",
    );
  }
  return trimmed;
}

async function withEtagGuard(etag: string | undefined, call: () => Promise<void>): Promise<void> {
  try {
    await call();
  } catch (error) {
    if (!etag || !(error instanceof PlayApiError)) throw error;
    const googleText = googleErrorText(error);
    if (isEtagMismatch(error.statusCode, googleText)) {
      throw new PlayApiError(
        "Google rejected this request: the subscription no longer matches the etag you passed.",
        "SUBSCRIPTION_ETAG_MISMATCH",
        error.statusCode,
        "Re-run gpc purchases subscription get <token> and check its state before retrying with the current etag. If an earlier attempt timed out, it may already have been applied.",
        googleText,
      );
    }
    throw error;
  }
}

/**
 * 409/412, or a 400 that is ABORTED (Google's concurrency status) or names the
 * etag. A 400 INVALID_ARGUMENT is a malformed request (e.g. a quoted etag), not
 * a changed subscription, so it passes through with Google's message.
 */
function isEtagMismatch(status: number | undefined, googleText: string): boolean {
  if (status === 409 || status === 412) return true;
  if (status !== 400 || /\bINVALID_ARGUMENT\b/.test(googleText)) return false;
  return /\bABORTED\b/.test(googleText) || /\betag\b/i.test(googleText);
}

export async function deferSubscriptionV2(
  client: PlayApiClient,
  packageName: string,
  token: string,
  deferDuration: string,
  etag?: string,
): Promise<SubscriptionsV2DeferResponse> {
  validatePackageName(packageName);
  const resolvedEtag =
    etag ?? (await client.purchases.getSubscriptionV2(packageName, token)).etag ?? "";
  return client.purchases.deferSubscriptionV2(packageName, token, {
    deferralContext: { etag: resolvedEtag, deferDuration },
  });
}

// --- orders.reviewrefund (chargeback review, Aug 2026) ---

/** CLI-facing refund preference, mapped to the Google Play API enum. */
export type RefundReviewPreference = "approve" | "decline" | "neutral";

const REFUND_PREFERENCES: Record<RefundReviewPreference, RefundPreference> = {
  approve: "APPROVE",
  decline: "DECLINE",
  neutral: "NEUTRAL",
};

/** Google Play rejects usage-event lists longer than this. */
const MAX_CONSUMPTION_USAGE_EVENTS = 1000;

/** consumptionPercentageMilliunits is capped at 100,000 (= 100%). */
const MAX_CONSUMPTION_MILLIUNITS = 100_000;

const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

export interface ReviewOrderRefundOptions {
  /** Token from the PendingRefundReviewNotification RTDN. */
  pendingRefundToken: string;
  preference: RefundReviewPreference;
  /** Whether a free sample, trial, or functionality info was offered before purchase. */
  sampleContentProvided: boolean;
  consumptionPercentageMilliunits?: number;
  consumptionUsageEvents?: ConsumptionUsageEvent[];
}

export interface ReviewOrderRefundResult {
  packageName: string;
  orderId: string;
  refundPreference: RefundPreference;
  sampleContentProvided: boolean;
  consumptionPercentageMilliunits?: number;
  consumptionUsageEventCount: number;
  submitted: boolean;
}

function invalidReviewRefund(message: string, suggestion: string): GpcError {
  return new GpcError(message, "ORDER_REVIEW_REFUND_INVALID", 2, suggestion);
}

/**
 * Respond to a chargeback review (PendingRefundReviewNotification) with a refund
 * preference and optional purchase-usage evidence. Google Play expects a response
 * within 24 hours of the notification.
 */
export async function reviewOrderRefund(
  client: PlayApiClient,
  packageName: string,
  orderId: string,
  options: ReviewOrderRefundOptions,
): Promise<ReviewOrderRefundResult> {
  validatePackageName(packageName);

  if (!orderId.trim()) {
    throw invalidReviewRefund(
      "orderId is required",
      "Pass the order ID from the pending refund review notification",
    );
  }

  const pendingRefundToken = options.pendingRefundToken.trim();
  if (!pendingRefundToken) {
    throw invalidReviewRefund(
      "pendingRefundToken is required and cannot be empty",
      "Pass --pending-refund-token with the token from the PendingRefundReviewNotification",
    );
  }

  const refundPreference = REFUND_PREFERENCES[options.preference];
  if (!refundPreference) {
    throw invalidReviewRefund(
      `Invalid refund preference "${options.preference}"`,
      "Use --preference with one of: approve, decline, neutral",
    );
  }

  const milliunits = options.consumptionPercentageMilliunits;
  if (milliunits !== undefined) {
    if (
      !Number.isInteger(milliunits) ||
      milliunits < 0 ||
      milliunits > MAX_CONSUMPTION_MILLIUNITS
    ) {
      throw invalidReviewRefund(
        `consumptionPercentageMilliunits must be an integer between 0 and ${MAX_CONSUMPTION_MILLIUNITS}, got ${milliunits}`,
        "Pass --consumption-percent with a value between 0 and 100",
      );
    }
  }

  const events = options.consumptionUsageEvents ?? [];
  if (events.length > MAX_CONSUMPTION_USAGE_EVENTS) {
    throw invalidReviewRefund(
      `consumptionUsageEvents has ${events.length} entries; Google Play rejects lists over ${MAX_CONSUMPTION_USAGE_EVENTS}`,
      `Trim the usage-events file to at most ${MAX_CONSUMPTION_USAGE_EVENTS} events`,
    );
  }

  events.forEach((event, index) => {
    const time = event.consumptionTime;
    if (time !== undefined && (!RFC3339.test(time) || Number.isNaN(Date.parse(time)))) {
      throw invalidReviewRefund(
        `consumptionUsageEvents[${index}].consumptionTime "${time}" is not an RFC 3339 timestamp`,
        "Use a timestamp like 2026-08-30T10:15:00Z",
      );
    }
    if (event.location && !event.location.regionCode?.trim()) {
      throw invalidReviewRefund(
        `consumptionUsageEvents[${index}].location.regionCode is required when a location is supplied`,
        'Set a CLDR region code such as "US" on each location',
      );
    }
  });

  await client.orders.reviewRefund(packageName, orderId, {
    pendingRefundToken,
    refundPreference,
    sampleContentProvided: options.sampleContentProvided,
    ...(milliunits !== undefined ? { consumptionPercentageMilliunits: milliunits } : {}),
    ...(events.length > 0 ? { consumptionUsageEvents: events } : {}),
  });

  return {
    packageName,
    orderId,
    refundPreference,
    sampleContentProvided: options.sampleContentProvided,
    ...(milliunits !== undefined ? { consumptionPercentageMilliunits: milliunits } : {}),
    consumptionUsageEventCount: events.length,
    submitted: true,
  };
}
