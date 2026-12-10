import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createApiClient, PlayApiError } from "@gpc-cli/api";
import {
  buildSchedulePlanTransitionRequest,
  cancelPlanTransition,
  createSubscription,
  schedulePlanTransition,
  updateSubscription,
} from "../src/index.js";

// Driven through the real api client with a stubbed fetch. Request shape from
// discovery rev 20261119 (CancelPlanTransitionRequest: productId required, etag
// optional; empty response). Google documents no errors for this method, so the
// error bodies here are invented; replace them with real ones from the T11 smoke.

const PKG = "com.example.app";
const ETAG = "CgQIARAB";

function googleError(code: number, status: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, status, message } }), {
    status: code,
    headers: { "Content-Type": "application/json" },
  });
}

const mockFetch = vi.fn();

function client() {
  return createApiClient({
    auth: { getAccessToken: vi.fn().mockResolvedValue("t") } as never,
    maxRetries: 0,
  });
}

async function caught(p: Promise<unknown>): Promise<PlayApiError> {
  try {
    await p;
  } catch (e) {
    return e as PlayApiError;
  }
  throw new Error("expected a rejection");
}

describe("cancelPlanTransition", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    mockFetch.mockResolvedValue(new Response("{}", { status: 200 }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    mockFetch.mockReset();
  });

  it("sends the product id and no etag key when none is passed", async () => {
    await expect(cancelPlanTransition(client(), PKG, "tok", " premium ")).resolves.toBeUndefined();
    expect(String(mockFetch.mock.calls[0][0])).toMatch(/tokens\/tok:cancelPlanTransition$/);
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({ productId: "premium" });
  });

  it("sends the etag when one is passed", async () => {
    await cancelPlanTransition(client(), PKG, "tok", "premium", ETAG);
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
      productId: "premium",
      etag: ETAG,
    });
  });

  it("refuses a blank product id or etag before calling Google", async () => {
    const err = await caught(cancelPlanTransition(client(), PKG, "tok", "  "));
    expect(err.code).toBe("PRODUCT_ID_REQUIRED");
    expect((err as unknown as { exitCode: number }).exitCode).toBe(2);
    const err2 = await caught(cancelPlanTransition(client(), PKG, "tok", "premium", " "));
    expect(err2.code).toBe("SUBSCRIPTION_ETAG_BLANK");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("maps a stale-etag rejection to SUBSCRIPTION_ETAG_MISMATCH", async () => {
    mockFetch.mockResolvedValueOnce(
      googleError(409, "ABORTED", "The provided etag does not match the current state."),
    );
    const err = await caught(cancelPlanTransition(client(), PKG, "tok", "premium", ETAG));
    expect(err.code).toBe("SUBSCRIPTION_ETAG_MISMATCH");
  });

  it("passes any other Google error through with Google's message", async () => {
    mockFetch.mockResolvedValueOnce(
      googleError(404, "NOT_FOUND", "No plan transition is in progress."),
    );
    const err = await caught(cancelPlanTransition(client(), PKG, "tok", "premium"));
    expect(err).toBeInstanceOf(PlayApiError);
    expect(err.code).not.toBe("SUBSCRIPTION_ETAG_MISMATCH");
    expect(err.code).not.toBe("TRANSITION_PRECONDITION_FAILED");
    expect(`${err.message} ${err.details ?? ""}`).toContain("No plan transition is in progress.");
  });
});

// --- schedulePlanTransition (Google guide, Dec 8 2026) ---
// Fixtures copy the subscription-transition-plans guide's examples: before
// scheduling, planTransitionDetails carries only the target productId and
// basePlanId; after, transitionInfo is added. A stale etag is documented as
// HTTP 400 FAILED_PRECONDITION.

const NOW = new Date("2026-12-10T12:00:00Z");
const DAY = 86_400_000;

function purchase(planTransitionDetails?: unknown, productId = "student-subscription") {
  return new Response(
    JSON.stringify({
      lineItems: [
        {
          productId,
          autoRenewingPlan: {
            autoRenewEnabled: true,
            ...(planTransitionDetails !== undefined && { planTransitionDetails }),
          },
        },
      ],
      etag: "AP4==",
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

const TARGET = { productId: "premium-subscription", basePlanId: "standard-monthly" };

function scheduled(state = "SCHEDULED") {
  return new Response(
    JSON.stringify({
      planTransitionDetails: {
        ...TARGET,
        transitionInfo: { transitionState: state, expectedTransitionTime: "2027-11-01T12:00:00Z" },
      },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

describe("buildSchedulePlanTransitionRequest", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  const base = { productId: " student-subscription ", mode: "tentative" };

  it("builds a tentative request from an RFC 3339 time", () => {
    expect(
      buildSchedulePlanTransitionRequest({ ...base, effectiveAfter: "2027-10-15T00:00:00Z" }),
    ).toEqual({
      productId: "student-subscription",
      earliestTransitionEffectiveTime: "2027-10-15T00:00:00.000Z",
      tentativeTransition: {},
    });
  });

  it("builds a definite request and sends the etag as given", () => {
    expect(
      buildSchedulePlanTransitionRequest({
        ...base,
        mode: " Definite ",
        effectiveAfter: "2027-10-15T02:00:00+02:00",
        etag: " AP4== ",
      }),
    ).toEqual({
      productId: "student-subscription",
      earliestTransitionEffectiveTime: "2027-10-15T00:00:00.000Z",
      definiteTransition: {},
      etag: "AP4==",
    });
  });

  it("turns --in-days into a time inside Google's 30 to 397 day window", () => {
    const at = (inDays: string) =>
      Date.parse(
        buildSchedulePlanTransitionRequest({ ...base, inDays }).earliestTransitionEffectiveTime,
      );
    expect(at("365")).toBe(NOW.getTime() + 365 * DAY);
    // The edges are pulled a few minutes inside, since Google measures from when the request arrives.
    expect(at("30")).toBeGreaterThan(NOW.getTime() + 30 * DAY);
    expect(at("30")).toBeLessThanOrEqual(NOW.getTime() + 30 * DAY + 10 * 60_000);
    expect(at("397")).toBeLessThan(NOW.getTime() + 397 * DAY);
    expect(at("397")).toBeGreaterThanOrEqual(NOW.getTime() + 397 * DAY - 10 * 60_000);
  });

  it.each([
    [{}, "TRANSITION_TIME_REQUIRED"],
    [{ effectiveAfter: "2027-10-15T00:00:00Z", inDays: "365" }, "TRANSITION_TIME_CONFLICT"],
    [{ effectiveAfter: "2027-10-15" }, "TRANSITION_TIME_INVALID"],
    [{ effectiveAfter: "2027-02-30T00:00:00Z" }, "TRANSITION_TIME_INVALID"],
    [{ inDays: "12.5" }, "TRANSITION_TIME_INVALID"],
    [{ inDays: "" }, "TRANSITION_TIME_INVALID"],
    [{ inDays: "29" }, "TRANSITION_TIME_OUT_OF_RANGE"],
    [{ inDays: "398" }, "TRANSITION_TIME_OUT_OF_RANGE"],
    [{ effectiveAfter: "2027-01-08T12:00:00Z" }, "TRANSITION_TIME_OUT_OF_RANGE"],
    [{ effectiveAfter: "2028-01-12T12:00:00Z" }, "TRANSITION_TIME_OUT_OF_RANGE"],
  ])("refuses %j with %s (exit 2)", (input, code) => {
    let err: { code?: string; exitCode?: number } = {};
    try {
      buildSchedulePlanTransitionRequest({ ...base, ...input });
    } catch (e) {
      err = e as typeof err;
    }
    expect(err.code).toBe(code);
    expect(err.exitCode).toBe(2);
  });

  it("names an unknown mode as invalid, not missing", () => {
    expect(() => buildSchedulePlanTransitionRequest({ ...base, mode: "maybe" })).toThrow(
      expect.objectContaining({ code: "TRANSITION_MODE_INVALID", exitCode: 2 }),
    );
  });

  it("names the computed date when --in-days is out of range", () => {
    expect(() => buildSchedulePlanTransitionRequest({ ...base, inDays: "29" })).toThrow(
      new Date(NOW.getTime() + 29 * DAY).toISOString(),
    );
  });

  it.each([undefined, ""])("requires --mode tentative|definite (got %j)", (mode) => {
    expect(() => buildSchedulePlanTransitionRequest({ ...base, mode, inDays: "365" })).toThrow(
      expect.objectContaining({ code: "TRANSITION_MODE_REQUIRED", exitCode: 2 }),
    );
  });

  it("refuses a blank product id or etag", () => {
    expect(() =>
      buildSchedulePlanTransitionRequest({ ...base, productId: " ", inDays: "365" }),
    ).toThrow(expect.objectContaining({ code: "PRODUCT_ID_REQUIRED" }));
    expect(() => buildSchedulePlanTransitionRequest({ ...base, inDays: "365", etag: " " })).toThrow(
      expect.objectContaining({ code: "SUBSCRIPTION_ETAG_BLANK" }),
    );
  });
});

describe("schedulePlanTransition", () => {
  const input = { productId: "student-subscription", mode: "tentative", inDays: "365" };
  // Callers build once and pass the request, so the confirmed time is the time sent.
  const request = () => buildSchedulePlanTransitionRequest(input);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    vi.stubGlobal("fetch", mockFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    mockFetch.mockReset();
  });

  it("reads the purchase, then schedules and returns Google's transition details", async () => {
    mockFetch.mockResolvedValueOnce(purchase(TARGET)).mockResolvedValueOnce(scheduled());
    const result = await schedulePlanTransition(client(), PKG, "tok", request());
    expect(String(mockFetch.mock.calls[0][0])).toMatch(/subscriptionsv2\/tokens\/tok$/);
    expect(String(mockFetch.mock.calls[1][0])).toMatch(/tokens\/tok:schedulePlanTransition$/);
    const body = JSON.parse(mockFetch.mock.calls[1][1].body);
    expect(body).toEqual({
      productId: "student-subscription",
      earliestTransitionEffectiveTime: new Date(NOW.getTime() + 365 * DAY).toISOString(),
      tentativeTransition: {},
    });
    expect(result.request).toEqual(body);
    expect(result.planTransitionDetails?.transitionInfo?.transitionState).toBe("SCHEDULED");
  });

  it("never fills in the etag from its own read", async () => {
    mockFetch.mockResolvedValueOnce(purchase(TARGET)).mockResolvedValueOnce(scheduled());
    await schedulePlanTransition(client(), PKG, "tok", request());
    expect(JSON.parse(mockFetch.mock.calls[1][1].body)).not.toHaveProperty("etag");
  });

  it.each([
    [
      "the product is not on the purchase",
      purchase(TARGET, "other-sub"),
      "SUBSCRIPTION_LINE_ITEM_NOT_FOUND",
    ],
    ["the base plan has no transition target", purchase(), "TRANSITION_TARGET_MISSING"],
    [
      "a transition is already scheduled",
      purchase({ ...TARGET, transitionInfo: { transitionState: "SCHEDULED" } }),
      "TRANSITION_ALREADY_SCHEDULED",
    ],
    [
      "a transition is in progress",
      purchase({ ...TARGET, transitionInfo: { transitionState: "IN_PROGRESS" } }),
      "TRANSITION_ALREADY_SCHEDULED",
    ],
    [
      "the purchase already transitioned once",
      purchase({ ...TARGET, transitionInfo: { transitionState: "COMPLETED" } }),
      "TRANSITION_ALREADY_COMPLETED",
    ],
  ])("refuses before scheduling when %s", async (_why, response, code) => {
    mockFetch.mockResolvedValueOnce(response);
    const err = await caught(schedulePlanTransition(client(), PKG, "tok", request()));
    expect(err.code).toBe(code);
    // State read from Google is an API outcome (4); a wrong --product-id is usage (2).
    expect((err as unknown as { exitCode: number }).exitCode).toBe(
      code === "SUBSCRIPTION_LINE_ITEM_NOT_FOUND" ? 2 : 4,
    );
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("schedules again after a cancelled transition", async () => {
    mockFetch
      .mockResolvedValueOnce(
        purchase({ ...TARGET, transitionInfo: { transitionState: "CANCELED" } }),
      )
      .mockResolvedValueOnce(scheduled());
    await expect(schedulePlanTransition(client(), PKG, "tok", request())).resolves.toBeDefined();
  });

  it("sends the request it was given, even after time has passed", async () => {
    const built = request();
    vi.setSystemTime(new Date(NOW.getTime() + 10 * 60_000));
    mockFetch.mockResolvedValueOnce(purchase(TARGET)).mockResolvedValueOnce(scheduled());
    await schedulePlanTransition(client(), PKG, "tok", built);
    expect(JSON.parse(mockFetch.mock.calls[1][1].body).earliestTransitionEffectiveTime).toBe(
      built.earliestTransitionEffectiveTime,
    );
  });

  it.each([
    ["no mode", {}, "TRANSITION_MODE_REQUIRED"],
    ["both modes", { tentativeTransition: {}, definiteTransition: {} }, "TRANSITION_MODE_INVALID"],
  ])("re-checks a request with %s before any request", async (_why, modes, code) => {
    const { tentativeTransition: _t, ...rest } = request();
    const err = await caught(
      schedulePlanTransition(client(), PKG, "tok", { ...rest, ...modes } as never),
    );
    expect(err.code).toBe(code);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("re-checks the window: a time that is no longer 30 days ahead is refused", async () => {
    const err = await caught(
      schedulePlanTransition(client(), PKG, "tok", {
        ...request(),
        earliestTransitionEffectiveTime: new Date(NOW.getTime() + 29 * DAY).toISOString(),
      }),
    );
    expect(err.code).toBe("TRANSITION_TIME_OUT_OF_RANGE");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  // Google documents 400 FAILED_PRECONDITION for a stale etag; the same status
  // may mean the transition can no longer change, so the code names both.
  it("maps 400 FAILED_PRECONDITION with an etag to TRANSITION_PRECONDITION_FAILED naming the etag", async () => {
    mockFetch
      .mockResolvedValueOnce(purchase(TARGET))
      .mockResolvedValueOnce(googleError(400, "FAILED_PRECONDITION", "Precondition check failed."));
    const err = await caught(
      schedulePlanTransition(
        client(),
        PKG,
        "tok",
        buildSchedulePlanTransitionRequest({ ...input, etag: "AP4==" }),
      ),
    );
    expect(err.code).toBe("TRANSITION_PRECONDITION_FAILED");
    expect(err.suggestion).toMatch(/etag/);
    expect(err.details).toContain("Precondition check failed.");
  });

  it("maps 400 FAILED_PRECONDITION without an etag without blaming one", async () => {
    mockFetch
      .mockResolvedValueOnce(purchase(TARGET))
      .mockResolvedValueOnce(googleError(400, "FAILED_PRECONDITION", "Precondition check failed."));
    const err = await caught(schedulePlanTransition(client(), PKG, "tok", request()));
    expect(err.code).toBe("TRANSITION_PRECONDITION_FAILED");
    expect(err.suggestion).not.toMatch(/etag/);
  });
});

describe("cancelPlanTransition stale etag (Google guide)", () => {
  beforeEach(() => vi.stubGlobal("fetch", mockFetch));
  afterEach(() => {
    vi.unstubAllGlobals();
    mockFetch.mockReset();
  });

  it("maps 400 FAILED_PRECONDITION to TRANSITION_PRECONDITION_FAILED, naming both causes", async () => {
    mockFetch.mockResolvedValueOnce(
      googleError(400, "FAILED_PRECONDITION", "Precondition check failed."),
    );
    const err = await caught(cancelPlanTransition(client(), PKG, "tok", "premium", ETAG));
    expect(err.code).toBe("TRANSITION_PRECONDITION_FAILED");
    expect(err.suggestion).toMatch(/etag/);
    expect(err.suggestion).toMatch(/definite transition can never be cancelled/);
  });
});

describe("transition target in the subscription catalog", () => {
  // Shape from the Dec 8 2026 release notes: BasePlan.transitionTargetConfig
  // { productId, basePlanId } on an auto-renewing base plan. Google validates
  // the catalog rules (same billing period, regions); GPC only passes it on.
  const student = {
    productId: "student_subscription",
    listings: [{ languageCode: "en-US", title: "Student" }],
    basePlans: [
      {
        basePlanId: "student-monthly",
        autoRenewingBasePlanType: { billingPeriodDuration: "P1M" },
        regionalConfigs: [{ regionCode: "US", price: { currencyCode: "USD", units: "4" } }],
        transitionTargetConfig: {
          productId: "premium_subscription",
          basePlanId: "standard-monthly",
        },
      },
    ],
  };

  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    mockFetch.mockImplementation(
      async () =>
        new Response(JSON.stringify(student), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    mockFetch.mockReset();
  });

  it("create sends transitionTargetConfig unchanged", async () => {
    await createSubscription(client(), PKG, student as never);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.basePlans[0].transitionTargetConfig).toEqual(
      student.basePlans[0].transitionTargetConfig,
    );
  });

  it("update sends transitionTargetConfig and masks basePlans", async () => {
    await updateSubscription(client(), PKG, "student_subscription", student as never);
    const [url, init] = mockFetch.mock.calls[0];
    expect(JSON.parse(init.body).basePlans[0].transitionTargetConfig).toEqual(
      student.basePlans[0].transitionTargetConfig,
    );
    expect(new URL(String(url)).searchParams.get("updateMask")).toContain("basePlans");
  });
});
