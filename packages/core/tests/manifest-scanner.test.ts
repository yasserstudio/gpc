import { describe, it, expect } from "vitest";
import { manifestScanner } from "../src/preflight/scanners/manifest-scanner";
import type { ManifestComponent, PreflightContext, ParsedManifest } from "../src/preflight/types";
import { DEFAULT_PREFLIGHT_CONFIG } from "../src/preflight/types";

function makeManifest(overrides: Partial<ParsedManifest> = {}): ParsedManifest {
  return {
    packageName: "com.example.app",
    versionCode: 42,
    versionName: "1.0.0",
    minSdk: 24,
    targetSdk: 36,
    debuggable: false,
    testOnly: false,
    usesCleartextTraffic: false,
    extractNativeLibs: true,
    permissions: [],
    features: [],
    activities: [],
    services: [],
    receivers: [],
    providers: [],
    metaData: {},
    ...overrides,
  };
}

function makeCtx(
  manifest: ParsedManifest,
  configOverrides: Partial<typeof DEFAULT_PREFLIGHT_CONFIG> = {},
): PreflightContext {
  return {
    manifest,
    config: { ...DEFAULT_PREFLIGHT_CONFIG, ...configOverrides },
  };
}

describe("manifestScanner", () => {
  it("returns no findings for a clean manifest", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ targetSdk: 37 })));
    expect(findings).toEqual([]);
  });

  it("notes the August 2027 target API 37 requirement when the app targets 36", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ targetSdk: 36 })));
    expect(findings).toHaveLength(1);
    const f = findings[0]!;
    expect(f.ruleId).toBe("targetSdk-api37-upcoming");
    expect(f.severity).toBe("info");
    expect(f.title).toContain("API 37");
    expect(f.message).toContain("August 2027");
    expect(f.message).toContain("API 36");
    expect(f.suggestion).toContain("600dp");
    expect(f.policyUrl).toContain("developer.android.com");
  });

  it("does not repeat the API 37 note when targetSdk is below the minimum", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ targetSdk: 33 })));
    expect(findings.map((f) => f.ruleId)).toEqual(["targetSdk-below-minimum"]);
  });

  it("does not add the API 37 note when the configured minimum is already 37", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(makeManifest({ targetSdk: 37 }), { targetSdkMinimum: 37 }),
    );
    expect(findings).toEqual([]);
  });

  describe("large-screen-restrictions-ignored", () => {
    const RULE = "large-screen-restrictions-ignored";
    const act = (name: string, extra: Partial<ManifestComponent> = {}): ManifestComponent => ({
      name,
      hasIntentFilter: false,
      ...extra,
    });
    async function ruleFindings(overrides: Partial<ParsedManifest>) {
      const findings = await manifestScanner.scan(makeCtx(makeManifest(overrides)));
      return findings.filter((f) => f.ruleId === RULE);
    }

    it("flags an activity locked to portrait, naming it and what it sets", async () => {
      const [f, ...rest] = await ruleFindings({
        activities: [act(".MainActivity"), act(".CropActivity", { screenOrientation: "portrait" })],
      });
      expect(rest).toEqual([]);
      expect(f!.severity).toBe("info");
      expect(f!.message).toContain(".CropActivity (screenOrientation=portrait)");
      expect(f!.message).not.toContain(".MainActivity");
      expect(f!.message).toContain("600dp");
      expect(f!.policyUrl).toContain("ff-restrictions-ignored");
    });

    it("counts resizeableActivity=false and aspect ratio limits", async () => {
      const [f] = await ruleFindings({
        activities: [
          act(".Fixed", { resizeableActivity: false }),
          act(".Wide", { maxAspectRatio: 2.1 }),
          act(".Narrow", { minAspectRatio: 1.33 }),
          act(".Free", { resizeableActivity: true }),
        ],
      });
      expect(f!.message).toContain(".Fixed (resizeableActivity=false)");
      expect(f!.message).toContain(".Wide (maxAspectRatio=2.1)");
      expect(f!.message).toContain(".Narrow (minAspectRatio=1.33)");
      expect(f!.message).not.toContain(".Free");
    });

    it("applies resizeableActivity=false on <application> to activities that do not set it", async () => {
      const [f] = await ruleFindings({
        resizeableActivity: false,
        activities: [act(".Main"), act(".Own", { resizeableActivity: true })],
      });
      expect(f!.message).toContain(".Main (resizeableActivity=false, from <application>)");
      expect(f!.message).not.toContain(".Own");
    });

    it("ignores orientations Android 17 does not list as restrictions", async () => {
      const findings = await ruleFindings({
        activities: ["unspecified", "user", "fullSensor", "fullUser", "behind", "sensor"].map((o) =>
          act(`.${o}`, { screenOrientation: o }),
        ),
      });
      expect(findings).toEqual([]);
    });

    it("skips games, which Android exempts by android:appCategory", async () => {
      const findings = await ruleFindings({
        appCategory: "game",
        activities: [act(".GameActivity", { screenOrientation: "landscape" })],
      });
      expect(findings).toEqual([]);
    });

    it("says Android 16 already ignores them when targeting API 36 without the opt-out", async () => {
      const [f] = await ruleFindings({
        targetSdk: 36,
        activities: [act(".A", { screenOrientation: "landscape" })],
      });
      expect(f!.message).toContain("API 36");
      expect(f!.message).not.toContain("PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY");
    });

    it("warns that the Android 16 opt-out ends at API 37", async () => {
      const appLevel = await ruleFindings({
        allowRestrictedResizability: true,
        activities: [act(".A", { screenOrientation: "portrait" })],
      });
      expect(appLevel[0]!.message).toContain("PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY");
      expect(appLevel[0]!.message).toContain("August 2027");
      const activityLevel = await ruleFindings({
        activities: [
          act(".A", { screenOrientation: "portrait", allowRestrictedResizability: true }),
        ],
      });
      expect(activityLevel[0]!.message).toContain("PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY");
    });

    it("says the opt-out has no effect when targeting API 37", async () => {
      const [f] = await ruleFindings({
        targetSdk: 37,
        allowRestrictedResizability: true,
        activities: [act(".A", { screenOrientation: "portrait" })],
      });
      expect(f!.message).toContain("API 37");
      expect(f!.message).toContain("no effect");
    });

    it("explains the upcoming change when targeting below API 36", async () => {
      const [f] = await ruleFindings({
        targetSdk: 35,
        activities: [act(".A", { screenOrientation: "portrait" })],
      });
      expect(f!.message).toContain("Once you target API 36");
    });

    it("lists at most five activities", async () => {
      const [f] = await ruleFindings({
        activities: [1, 2, 3, 4, 5, 6, 7].map((n) =>
          act(`.A${n}`, { screenOrientation: "portrait" }),
        ),
      });
      expect(f!.message).toContain(".A5");
      expect(f!.message).not.toContain(".A6");
      expect(f!.message).toContain("and 2 more");
      expect(f!.title).toContain("7 activities");
    });
  });

  it("flags targetSdk below minimum as critical", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ targetSdk: 33 })));
    const f = findings.find((f) => f.ruleId === "targetSdk-below-minimum");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("critical");
    expect(f!.message).toContain("33");
  });

  it("passes when targetSdk equals minimum", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ targetSdk: 36 })));
    expect(findings.find((f) => f.ruleId === "targetSdk-below-minimum")).toBeUndefined();
  });

  it("respects custom targetSdkMinimum config", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(makeManifest({ targetSdk: 34 }), { targetSdkMinimum: 34 }),
    );
    expect(findings.find((f) => f.ruleId === "targetSdk-below-minimum")).toBeUndefined();
  });

  it("flags debuggable=true as critical", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ debuggable: true })));
    const f = findings.find((f) => f.ruleId === "debuggable-true");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("critical");
  });

  it("flags testOnly=true as critical", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ testOnly: true })));
    const f = findings.find((f) => f.ruleId === "testOnly-true");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("critical");
  });

  it("flags versionCode <= 0 as error", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ versionCode: 0 })));
    const f = findings.find((f) => f.ruleId === "versionCode-invalid");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("error");
  });

  it("flags cleartext traffic on API 28+ as warning", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(makeManifest({ usesCleartextTraffic: true, targetSdk: 28 })),
    );
    const f = findings.find((f) => f.ruleId === "cleartext-traffic");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("warning");
  });

  it("does not flag cleartext traffic on API < 28", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(makeManifest({ usesCleartextTraffic: true, targetSdk: 27 }), {
        targetSdkMinimum: 27,
      }),
    );
    expect(findings.find((f) => f.ruleId === "cleartext-traffic")).toBeUndefined();
  });

  it("flags missing exported on components with intent filters (API 31+)", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          activities: [
            { name: ".MainActivity", exported: undefined, hasIntentFilter: true },
            { name: ".OtherActivity", exported: true, hasIntentFilter: true },
          ],
        }),
      ),
    );
    const f = findings.filter((f) => f.ruleId === "missing-exported");
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toContain("MainActivity");
  });

  it("does not flag missing exported without intent filters", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          activities: [{ name: ".InternalActivity", exported: undefined, hasIntentFilter: false }],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "missing-exported")).toBeUndefined();
  });

  it("warns once when FOREGROUND_SERVICE is requested but no service declares a type", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          permissions: ["android.permission.FOREGROUND_SERVICE"],
          services: [
            { name: ".SyncService", hasIntentFilter: false },
            {
              name: "com.google.firebase.messaging.FirebaseMessagingService",
              hasIntentFilter: true,
            },
          ],
        }),
      ),
    );
    const f = findings.filter((f) => f.ruleId === "foreground-service-type-missing");
    expect(f).toHaveLength(1);
    expect(f[0]!.severity).toBe("warning");
    expect(f[0]!.message).toContain("startForeground()");
  });

  it("names typed foreground service permissions when no service declares a type", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.FOREGROUND_SERVICE_DATA_SYNC",
          ],
          services: [{ name: ".SyncService", hasIntentFilter: false }],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "foreground-service-type-missing");
    expect(f!.message).toContain("FOREGROUND_SERVICE_DATA_SYNC");
  });

  it("does not flag untyped background services when another service declares a type (#116 smoke test)", async () => {
    // Real Flutter/Firebase apps ship many library services that never run in the
    // foreground; only services that call startForeground() need a type.
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          permissions: ["android.permission.FOREGROUND_SERVICE"],
          services: [
            {
              name: ".PlayerService",
              hasIntentFilter: false,
              foregroundServiceType: "mediaPlayback",
            },
            {
              name: "androidx.work.impl.background.systemjob.SystemJobService",
              hasIntentFilter: false,
            },
            {
              name: "com.google.firebase.messaging.FirebaseMessagingService",
              hasIntentFilter: true,
            },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "foreground-service-type-missing")).toBeUndefined();
  });

  it("does not flag apps without FOREGROUND_SERVICE or below API 34", async () => {
    const service = { name: ".SyncService", hasIntentFilter: false };
    const noPerm = await manifestScanner.scan(
      makeCtx(makeManifest({ targetSdk: 36, services: [service] })),
    );
    const oldTarget = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 33,
          permissions: ["android.permission.FOREGROUND_SERVICE"],
          services: [service],
        }),
      ),
    );
    expect(noPerm.find((f) => f.ruleId === "foreground-service-type-missing")).toBeUndefined();
    expect(oldTarget.find((f) => f.ruleId === "foreground-service-type-missing")).toBeUndefined();
  });

  it("does not flag foregroundServiceType when declared", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          targetSdk: 36,
          permissions: ["android.permission.FOREGROUND_SERVICE"],
          services: [
            { name: ".MyService", hasIntentFilter: false, foregroundServiceType: "location" },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "foreground-service-type-missing")).toBeUndefined();
  });

  it("flags minSdk < 21 as info", async () => {
    const findings = await manifestScanner.scan(makeCtx(makeManifest({ minSdk: 19 })));
    const f = findings.find((f) => f.ruleId === "minSdk-below-21");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("info");
  });

  it("flags exported service without permission", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          services: [{ name: "com.example.MyService", exported: true, hasIntentFilter: true }],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "exported-no-permission");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("warning");
    expect(f!.message).toContain("MyService");
  });

  it("skips exported component with permission", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          services: [
            {
              name: "com.example.MyService",
              exported: true,
              permission: "com.example.PERM",
              hasIntentFilter: false,
            },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "exported-no-permission")).toBeUndefined();
  });

  it("skips main launcher activity", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          activities: [
            {
              name: "com.example.MainActivity",
              exported: true,
              hasIntentFilter: true,
              intentActions: ["android.intent.action.MAIN"],
              intentCategories: ["android.intent.category.LAUNCHER"],
            },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "exported-no-permission")).toBeUndefined();
  });

  it("skips non-exported components", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          receivers: [{ name: "com.example.MyReceiver", exported: false, hasIntentFilter: false }],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "exported-no-permission")).toBeUndefined();
  });

  // --- April 2026 policy: Geofencing foreground service ---

  it("flags foreground service with location type + background location", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.ACCESS_BACKGROUND_LOCATION",
          ],
          services: [
            {
              name: ".GeoService",
              hasIntentFilter: false,
              foregroundServiceType: "location",
            },
          ],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "geofencing-foreground-service");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("warning");
    expect(f!.message).toContain("GeoService");
  });

  it("does not flag location foreground service without background location", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: ["android.permission.FOREGROUND_SERVICE"],
          services: [
            {
              name: ".TrackingService",
              hasIntentFilter: false,
              foregroundServiceType: "location",
            },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "geofencing-foreground-service")).toBeUndefined();
  });

  it("does not flag when no foreground services exist", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: ["android.permission.ACCESS_BACKGROUND_LOCATION"],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "geofencing-foreground-service")).toBeUndefined();
  });

  it("flags pipe-separated foregroundServiceType containing location", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.ACCESS_BACKGROUND_LOCATION",
          ],
          services: [
            {
              name: ".TrackingService",
              hasIntentFilter: false,
              foregroundServiceType: "location|dataSync",
            },
          ],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "geofencing-foreground-service");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("warning");
  });

  it("does not false-positive on foregroundServiceType substring like relocation", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.ACCESS_BACKGROUND_LOCATION",
          ],
          services: [
            {
              name: ".RelocService",
              hasIntentFilter: false,
              foregroundServiceType: "relocation",
            },
          ],
        }),
      ),
    );
    expect(findings.find((f) => f.ruleId === "geofencing-foreground-service")).toBeUndefined();
  });

  it("flags hex foregroundServiceType with location bit set", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.ACCESS_BACKGROUND_LOCATION",
          ],
          services: [
            {
              name: ".GeoService",
              hasIntentFilter: false,
              foregroundServiceType: "0x9", // dataSync(1) | location(8) in hex
            },
          ],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "geofencing-foreground-service");
    expect(f).toBeDefined();
  });

  it("flags numeric foregroundServiceType with location bit set", async () => {
    const findings = await manifestScanner.scan(
      makeCtx(
        makeManifest({
          permissions: [
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.ACCESS_BACKGROUND_LOCATION",
          ],
          services: [
            {
              name: ".GeoService",
              hasIntentFilter: false,
              foregroundServiceType: "9", // dataSync(1) | location(8)
            },
          ],
        }),
      ),
    );
    const f = findings.find((f) => f.ruleId === "geofencing-foreground-service");
    expect(f).toBeDefined();
    expect(f!.severity).toBe("warning");
  });
});
