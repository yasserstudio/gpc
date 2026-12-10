import { describe, it, expect } from "vitest";
import { buildChecklist, renderChecklistMarkdown } from "../src/index.js";

describe("buildChecklist", () => {
  it("marks account as done when authenticated", () => {
    const result = buildChecklist({ authenticated: true, accountEmail: "test@example.com" });
    const account = result.items.find((i) => i.id === "account-active");
    expect(account?.status).toBe("done");
    expect(account?.detail).toContain("test@example.com");
  });

  it("marks account as action-needed when not authenticated", () => {
    const result = buildChecklist({ authenticated: false });
    const account = result.items.find((i) => i.id === "account-active");
    expect(account?.status).toBe("action-needed");
  });

  it("marks manual steps as cannot-detect by default", () => {
    const result = buildChecklist({ authenticated: true });
    const identity = result.items.find((i) => i.id === "identity-verified");
    expect(identity?.status).toBe("cannot-detect");
    expect(identity?.actionUrl).toBeDefined();
  });

  it("resolves manual steps from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "identity-verified": true, "auto-registration-reviewed": false },
    });
    const identity = result.items.find((i) => i.id === "identity-verified");
    expect(identity?.status).toBe("done");
    const autoReg = result.items.find((i) => i.id === "auto-registration-reviewed");
    expect(autoReg?.status).toBe("action-needed");
  });

  it("includes a market-aware enforcement-timeline step (Sep 30 2026)", () => {
    const result = buildChecklist({ authenticated: true });
    const markets = result.items.find((i) => i.id === "enforcement-markets");
    expect(markets).toBeDefined();
    expect(markets?.status).toBe("cannot-detect");
    expect(markets?.detail).toContain("September 30, 2026");
    expect(markets?.detail).toContain("Brazil");
    expect(markets?.detail).toContain("Play App Signing");
  });

  it("includes app-accessible when provided", () => {
    const result = buildChecklist({ authenticated: true, appAccessible: true });
    const app = result.items.find((i) => i.id === "app-accessible");
    expect(app?.status).toBe("done");
  });

  it("marks bundle-uploaded as done when count > 0", () => {
    const result = buildChecklist({ authenticated: true, bundleCount: 5 });
    const bundle = result.items.find((i) => i.id === "bundle-uploaded");
    expect(bundle?.status).toBe("done");
    expect(bundle?.detail).toContain("5 bundles");
  });

  it("marks bundle-uploaded as action-needed when count is 0", () => {
    const result = buildChecklist({ authenticated: true, bundleCount: 0 });
    const bundle = result.items.find((i) => i.id === "bundle-uploaded");
    expect(bundle?.status).toBe("action-needed");
  });

  it("marks play-app-signing as done when has generated APKs", () => {
    const result = buildChecklist({ authenticated: true, hasGeneratedApks: true });
    const signing = result.items.find((i) => i.id === "play-app-signing");
    expect(signing?.status).toBe("done");
  });

  it("marks play-app-signing as action-needed when no generated APKs", () => {
    const result = buildChecklist({ authenticated: true, hasGeneratedApks: false });
    const signing = result.items.find((i) => i.id === "play-app-signing");
    expect(signing?.status).toBe("action-needed");
  });

  it("computes completed count correctly", () => {
    const result = buildChecklist({
      authenticated: true,
      appAccessible: true,
      bundleCount: 3,
      hasGeneratedApks: true,
      interactiveAnswers: { "identity-verified": true },
    });
    expect(result.completed).toBe(5);
    expect(result.total).toBe(14);
  });

  it("uses singular for 1 bundle", () => {
    const result = buildChecklist({ authenticated: true, bundleCount: 1 });
    const bundle = result.items.find((i) => i.id === "bundle-uploaded");
    expect(bundle?.detail).toBe("1 bundle on file");
  });

  it("marks app-accessible as action-needed when false", () => {
    const result = buildChecklist({ authenticated: true, appAccessible: false });
    const app = result.items.find((i) => i.id === "app-accessible");
    expect(app?.status).toBe("action-needed");
    expect(app?.detail).toContain("Could not access");
  });

  it("resolves additional-keys manual step from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "additional-keys": true },
    });
    const keys = result.items.find((i) => i.id === "additional-keys");
    expect(keys?.status).toBe("done");
  });

  it("marks additional-keys as action-needed when answered no", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "additional-keys": false },
    });
    const keys = result.items.find((i) => i.id === "additional-keys");
    expect(keys?.status).toBe("action-needed");
    expect(keys?.actionUrl).toBeDefined();
  });

  it("omits app/bundle/signing items when not provided", () => {
    const result = buildChecklist({ authenticated: true });
    expect(result.items.find((i) => i.id === "app-accessible")).toBeUndefined();
    expect(result.items.find((i) => i.id === "bundle-uploaded")).toBeUndefined();
    expect(result.items.find((i) => i.id === "play-app-signing")).toBeUndefined();
    expect(result.total).toBe(11);
  });

  it("includes a memory quality step citing the February 15, 2027 deadline", () => {
    const result = buildChecklist({ authenticated: true });
    const memory = result.items.find((i) => i.id === "memory-quality-thresholds");
    expect(memory).toBeDefined();
    expect(memory?.status).toBe("cannot-detect");
    expect(memory?.detail).toContain("February 15, 2027");
    expect(memory?.detail).toContain("more than 10 MB of DEX code");
    expect(memory?.detail).toContain("50 MB");
    expect(memory?.detail).toContain("paused new installs");
    expect(memory?.detail).toContain("DEX code optimization");
    expect(memory?.detail).toContain("25%");
    expect(memory?.actionUrl).toContain("android-developers.googleblog.com");
  });

  it("includes a Restore Credentials step citing the April 2027 requirement", () => {
    const result = buildChecklist({ authenticated: true });
    const restore = result.items.find((i) => i.id === "restore-credentials");
    expect(restore).toBeDefined();
    expect(restore?.status).toBe("cannot-detect");
    expect(restore?.detail).toContain("April 2027");
    expect(restore?.detail).toContain("Restore Credentials API");
    expect(restore?.detail).toContain("Games are currently exempt");
    expect(restore?.actionUrl).toContain("restore-credentials");
  });

  it("resolves the 2027 quality steps from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "memory-quality-thresholds": true, "restore-credentials": false },
    });
    expect(result.items.find((i) => i.id === "memory-quality-thresholds")?.status).toBe("done");
    expect(result.items.find((i) => i.id === "restore-credentials")?.status).toBe("action-needed");
  });

  it("includes an adaptive quality step citing Tier 3 on foldables from April 2027", () => {
    const result = buildChecklist({ authenticated: true });
    const tier3 = result.items.find((i) => i.id === "adaptive-quality-tier3");
    expect(tier3).toBeDefined();
    expect(tier3?.status).toBe("cannot-detect");
    expect(tier3?.detail).toContain("Starting April 2027");
    expect(tier3?.detail).toContain("Tier 3");
    expect(tier3?.detail).toContain("foldables");
    expect(tier3?.detail).toContain("no longer be able to publish or update");
    expect(tier3?.detail).toContain("Games");
    expect(tier3?.detail).toContain("August 2027");
    expect(tier3?.detail).toContain("API level 37");
    expect(tier3?.actionUrl).toContain("adaptive-app-quality/tier-3");
  });

  it("includes a foldable screenshots step with the app and game counts", () => {
    const result = buildChecklist({ authenticated: true });
    const shots = result.items.find((i) => i.id === "foldable-screenshots");
    expect(shots).toBeDefined();
    expect(shots?.status).toBe("cannot-detect");
    expect(shots?.detail).toContain("April 2027");
    expect(shots?.detail).toContain("3 foldable screenshots");
    expect(shots?.detail).toContain("2 phone screenshots");
    expect(shots?.detail).toContain("1 phone screenshot");
    expect(shots?.actionUrl).toContain("support.google.com");
  });

  it("resolves the adaptive quality steps from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "adaptive-quality-tier3": true, "foldable-screenshots": false },
    });
    expect(result.items.find((i) => i.id === "adaptive-quality-tier3")?.status).toBe("done");
    const shots = result.items.find((i) => i.id === "foldable-screenshots");
    expect(shots?.status).toBe("action-needed");
    expect(shots?.actionUrl).toBeDefined();
  });

  it("includes an all-apps-registered step citing the July 15 2026 registration mandate", () => {
    const result = buildChecklist({ authenticated: true });
    const reg = result.items.find((i) => i.id === "all-apps-registered");
    expect(reg).toBeDefined();
    expect(reg?.status).toBe("cannot-detect");
    expect(reg?.detail).toContain("July 15, 2026");
    expect(reg?.detail).toContain("registered in Play Console");
    expect(reg?.actionUrl).toBeDefined();
  });

  it("resolves all-apps-registered from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "all-apps-registered": true },
    });
    const reg = result.items.find((i) => i.id === "all-apps-registered");
    expect(reg?.status).toBe("done");
  });

  it("includes a trader status step citing the February 1, 2027 deadline and March 1 display", () => {
    const result = buildChecklist({ authenticated: true });
    const ids = result.items.map((i) => i.id);
    expect(ids.indexOf("trader-status-declared")).toBe(ids.indexOf("all-apps-registered") + 1);
    const trader = result.items.find((i) => i.id === "trader-status-declared");
    expect(trader?.status).toBe("cannot-detect");
    expect(trader?.detail).toContain("February 1, 2027");
    expect(trader?.detail).toContain("March 1, 2027");
    expect(trader?.detail).toContain("non-trader");
    expect(trader?.actionUrl).toBe(
      "https://support.google.com/googleplay/android-developer/answer/17594752",
    );
  });

  it("resolves the trader status step from interactive answers", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "trader-status-declared": false },
    });
    const trader = result.items.find((i) => i.id === "trader-status-declared");
    expect(trader?.status).toBe("action-needed");
    expect(trader?.actionUrl).toBeDefined();
  });
});

describe("renderChecklistMarkdown", () => {
  it("renders a markdown checklist", () => {
    const result = buildChecklist({
      authenticated: true,
      appAccessible: true,
      bundleCount: 2,
      hasGeneratedApks: true,
    });
    const md = renderChecklistMarkdown(result, "sa@project.iam.gserviceaccount.com");
    expect(md).toContain("# Developer Verification Checklist");
    expect(md).toContain("sa@project.iam.gserviceaccount.com");
    expect(md).toContain("- [x] Play Console account active");
    expect(md).toContain("- [ ] Identity verification complete");
    expect(md).toContain("- [x] App accessible via API");
    expect(md).toContain("- [x] At least one bundle uploaded");
    expect(md).toContain("- [x] Play App Signing enrolled");
  });

  it("includes action URLs for incomplete items", () => {
    const result = buildChecklist({ authenticated: false });
    const md = renderChecklistMarkdown(result, "unknown");
    expect(md).toContain("https://play.google.com/console");
  });

  it("omits action URLs for done items", () => {
    const result = buildChecklist({
      authenticated: true,
      interactiveAnswers: { "identity-verified": true },
    });
    const md = renderChecklistMarkdown(result, "test@example.com");
    const identityLine = md.split("\n").find((l) => l.includes("Identity verification complete"));
    expect(identityLine).toContain("[x]");
    const identityIndex = md.split("\n").indexOf(identityLine!);
    const nextLines = md
      .split("\n")
      .slice(identityIndex + 1, identityIndex + 3)
      .join("\n");
    expect(nextLines).not.toContain("play.google.com/console/developers/settings");
  });

  it("includes progress count", () => {
    const result = buildChecklist({ authenticated: true, bundleCount: 0 });
    const md = renderChecklistMarkdown(result, "test@example.com");
    expect(md).toMatch(/Progress: \d+\/\d+/);
  });
});
