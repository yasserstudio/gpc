import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Drives the REAL createProgram(); only the API client is mocked (T6).

vi.mock("@gpc-cli/config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@gpc-cli/config")>();
  return {
    ...actual,
    loadConfig: vi.fn().mockResolvedValue({ app: "com.example.app" }),
    getCacheDir: () => "/tmp/gpc-test-cache",
  };
});

const getClient = vi.fn();
vi.mock("../src/resolve.js", () => ({
  resolvePackageName: vi.fn().mockReturnValue("com.example.app"),
  getClient: (...a: unknown[]) => getClient(...a),
}));

async function runCli(...args: string[]): Promise<string> {
  const argv = ["node", "gpc", ...args];
  const origArgv = process.argv;
  process.argv = argv;
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    const { createProgram, runProgram } = await import("../src/program.js");
    const program = await createProgram();
    await runProgram(program, argv);
    return log.mock.calls.map((c) => String(c[0])).join("\n");
  } finally {
    process.argv = origArgv;
  }
}

const failure = (p: Promise<unknown>) =>
  p.then(
    () => undefined,
    (e: { code?: string; exitCode?: number }) => e,
  );

const cmd = ["purchases", "subscription", "schedule-transition", "tok-1"];
const NOW = new Date("2026-12-10T12:00:00Z");

// Response shapes from Google's subscription-transition-plans guide (Dec 8 2026).
const purchase = {
  lineItems: [
    {
      productId: "student-subscription",
      autoRenewingPlan: {
        autoRenewEnabled: true,
        planTransitionDetails: {
          productId: "premium-subscription",
          basePlanId: "standard-monthly",
        },
      },
    },
  ],
  etag: "AP4==",
};
const scheduled = {
  planTransitionDetails: {
    productId: "premium-subscription",
    basePlanId: "standard-monthly",
    transitionInfo: {
      transitionState: "SCHEDULED",
      expectedTransitionTime: "2027-11-01T12:00:00Z",
    },
  },
};

describe("purchases subscription schedule-transition", () => {
  const schedulePlanTransition = vi.fn();
  const getSubscriptionV2 = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    vi.spyOn(console, "error").mockImplementation(() => {});
    getSubscriptionV2.mockResolvedValue(purchase);
    schedulePlanTransition.mockResolvedValue(scheduled);
    getClient.mockResolvedValue({ purchases: { getSubscriptionV2, schedulePlanTransition } });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    getClient.mockReset();
    schedulePlanTransition.mockReset();
    getSubscriptionV2.mockReset();
    process.exitCode = undefined;
  });

  const args = ["--product-id", "student-subscription", "--mode", "tentative"];

  it("schedules with the computed time and reports Google's expected time", async () => {
    const out = await runCli(...cmd, ...args, "--effective-after", "2027-10-15T00:00:00Z", "--yes");
    expect(schedulePlanTransition).toHaveBeenCalledWith("com.example.app", "tok-1", {
      productId: "student-subscription",
      earliestTransitionEffectiveTime: "2027-10-15T00:00:00.000Z",
      tentativeTransition: {},
    });
    expect(out).toContain("premium-subscription/standard-monthly");
    expect(out).toContain("2027-11-01T12:00:00Z");
  });

  it("--json prints the request time, mode and Google's transition details", async () => {
    const out = await runCli("--output", "json", ...cmd, ...args, "--in-days", "365", "--yes");
    expect(JSON.parse(out)).toEqual({
      productId: "student-subscription",
      mode: "tentative",
      earliestTransitionEffectiveTime: new Date(NOW.getTime() + 365 * 86_400_000).toISOString(),
      planTransitionDetails: scheduled.planTransitionDetails,
    });
  });

  it("sends definiteTransition and the etag as given", async () => {
    await runCli(
      ...cmd,
      "--product-id",
      "student-subscription",
      "--mode",
      "definite",
      "--in-days",
      "365",
      "--etag",
      "AP4==",
      "--yes",
    );
    expect(schedulePlanTransition.mock.calls[0][2]).toMatchObject({
      definiteTransition: {},
      etag: "AP4==",
    });
  });

  it("is a money confirm: non-interactive without --yes exits 2 and sends nothing", async () => {
    const err = await failure(runCli("--no-interactive", ...cmd, ...args, "--in-days", "365"));
    expect(err).toMatchObject({ code: "CONFIRMATION_REQUIRED", exitCode: 2 });
    expect(err.suggestion).toContain("changes what the subscriber pays");
    expect(getClient).not.toHaveBeenCalled();
  });

  it("the definite confirmation says it can never be cancelled", async () => {
    const err = (await failure(
      runCli(
        "--no-interactive",
        ...cmd,
        "--product-id",
        "student-subscription",
        "--mode",
        "definite",
        "--in-days",
        "365",
      ),
    )) as { message?: string };
    expect(err.message).toMatch(/can never be cancelled/);
  });

  it("--dry-run checks the input, prints the request and sends nothing", async () => {
    const out = await runCli(
      "--no-interactive",
      "--dry-run",
      "--output",
      "json",
      ...cmd,
      ...args,
      "--in-days",
      "365",
    );
    expect(getClient).not.toHaveBeenCalled();
    expect(out).toContain("earliestTransitionEffectiveTime");
    expect(out).toContain("tentative");
  });

  it.each([
    [["--product-id", "student-subscription", "--in-days", "365"], "TRANSITION_MODE_REQUIRED"],
    [args, "TRANSITION_TIME_REQUIRED"],
    [[...args, "--in-days", "10"], "TRANSITION_TIME_OUT_OF_RANGE"],
    [
      [...args, "--in-days", "365", "--effective-after", "2027-10-15T00:00:00Z"],
      "TRANSITION_TIME_CONFLICT",
    ],
  ])("%j fails with %s (exit 2) even on --dry-run", async (extra, code) => {
    const err = await failure(runCli("--dry-run", ...cmd, ...extra));
    expect(err).toMatchObject({ code, exitCode: 2 });
    expect(getClient).not.toHaveBeenCalled();
  });

  it("--product-id is required (usage error)", async () => {
    const err = await failure(runCli(...cmd, "--mode", "tentative", "--in-days", "365", "--yes"));
    expect(err?.exitCode).toBe(2);
    expect(schedulePlanTransition).not.toHaveBeenCalled();
  });

  it("refuses when a transition is already scheduled, without scheduling", async () => {
    getSubscriptionV2.mockResolvedValue({
      lineItems: [
        {
          productId: "student-subscription",
          autoRenewingPlan: { planTransitionDetails: scheduled.planTransitionDetails },
        },
      ],
    });
    const err = await failure(runCli(...cmd, ...args, "--in-days", "365", "--yes"));
    expect(err).toMatchObject({ code: "TRANSITION_ALREADY_SCHEDULED", exitCode: 4 });
    expect(schedulePlanTransition).not.toHaveBeenCalled();
  });
});
