// Named exports only. No default export.

import { ADAPTIVE_QUALITY } from "../../adaptive-quality.js";
import type {
  ManifestComponent,
  ParsedManifest,
  PreflightContext,
  PreflightFinding,
  PreflightScanner,
} from "../types.js";

export const manifestScanner: PreflightScanner = {
  name: "manifest",
  description: "Checks AndroidManifest.xml for target SDK, debug flags, and component declarations",
  requires: ["manifest"],

  async scan(ctx: PreflightContext): Promise<PreflightFinding[]> {
    const manifest = ctx.manifest;
    if (!manifest) {
      throw new Error('The "manifest" scanner requires manifest in the preflight context');
    }
    const findings: PreflightFinding[] = [];
    const minTargetSdk = ctx.config.targetSdkMinimum;

    // targetSdkVersion check
    if (manifest.targetSdk < minTargetSdk) {
      findings.push({
        scanner: "manifest",
        ruleId: "targetSdk-below-minimum",
        severity: "critical",
        title: `targetSdkVersion ${manifest.targetSdk} is below the required ${minTargetSdk}`,
        message: `Google Play requires targetSdkVersion >= ${minTargetSdk} for new apps and updates. Your app targets API ${manifest.targetSdk}.`,
        suggestion: `Update targetSdkVersion to ${minTargetSdk} or higher in your build.gradle file.`,
        policyUrl: "https://developer.android.com/google/play/requirements/target-sdk",
      });
    }

    // Timeline note toward the next required target API level. Skipped when the app is
    // already below the minimum (that critical finding covers it) or the configured
    // minimum has caught up.
    const nextApi = ADAPTIVE_QUALITY.targetApiLevel;
    if (
      manifest.targetSdk >= minTargetSdk &&
      manifest.targetSdk < nextApi &&
      minTargetSdk < nextApi
    ) {
      findings.push({
        scanner: "manifest",
        // Rule IDs are stable public names: keep this one when the level moves on.
        ruleId: "targetSdk-api37-upcoming",
        severity: "info",
        title: `Google Play will require target API ${nextApi} from ${ADAPTIVE_QUALITY.targetApiLabel}`,
        message: `From ${ADAPTIVE_QUALITY.targetApiLabel}, new apps and updates must target API level ${nextApi} (Android 17) to be submitted to Google Play. Your app targets API ${manifest.targetSdk}.`,
        suggestion: `Plan the move to targetSdkVersion ${nextApi}. Android 17 removes the opt-out for orientation and resizability restrictions on large screens (smallest width 600dp and up), so test on a foldable and a tablet emulator.`,
        policyUrl: ADAPTIVE_QUALITY.appsAnnouncementUrl,
      });
    }

    const restrictions = largeScreenRestrictionsFinding(manifest);
    if (restrictions) findings.push(restrictions);

    // debuggable check
    if (manifest.debuggable) {
      findings.push({
        scanner: "manifest",
        ruleId: "debuggable-true",
        severity: "critical",
        title: "App is marked as debuggable",
        message:
          'android:debuggable="true" is set in the manifest. Google Play rejects debuggable release builds.',
        suggestion:
          "Remove android:debuggable from your manifest or set it to false. Release builds should never be debuggable.",
      });
    }

    // testOnly check
    if (manifest.testOnly) {
      findings.push({
        scanner: "manifest",
        ruleId: "testOnly-true",
        severity: "critical",
        title: "App is marked as testOnly",
        message:
          'android:testOnly="true" is set in the manifest. Google Play rejects testOnly builds.',
        suggestion:
          "Remove android:testOnly from your manifest. This flag is only for development builds.",
      });
    }

    // versionCode check
    if (manifest.versionCode <= 0) {
      findings.push({
        scanner: "manifest",
        ruleId: "versionCode-invalid",
        severity: "error",
        title: "Invalid versionCode",
        message: `versionCode is ${manifest.versionCode}. It must be a positive integer.`,
        suggestion: "Set a valid versionCode in your build.gradle file.",
      });
    }

    // cleartext traffic
    if (manifest.usesCleartextTraffic && manifest.targetSdk >= 28) {
      findings.push({
        scanner: "manifest",
        ruleId: "cleartext-traffic",
        severity: "warning",
        title: "Cleartext HTTP traffic is allowed",
        message:
          'android:usesCleartextTraffic="true" allows unencrypted HTTP connections. This is a security risk.',
        suggestion:
          'Set android:usesCleartextTraffic="false" and use HTTPS. If specific domains need HTTP, use a network security config.',
        policyUrl: "https://developer.android.com/privacy-and-security/security-config",
      });
    }

    // missing android:exported on components with intent filters (required API 31+)
    if (manifest.targetSdk >= 31) {
      const allComponents = [
        ...manifest.activities,
        ...manifest.services,
        ...manifest.receivers,
        ...manifest.providers,
      ];

      for (const comp of allComponents) {
        if (comp.hasIntentFilter && comp.exported === undefined) {
          findings.push({
            scanner: "manifest",
            ruleId: "missing-exported",
            severity: "error",
            title: `Missing android:exported on ${comp.name}`,
            message: `Component "${comp.name}" has an intent-filter but no android:exported attribute. This is required for apps targeting API 31+.`,
            suggestion: `Add android:exported="true" or android:exported="false" to the <activity>, <service>, <receiver>, or <provider> declaration for "${comp.name}".`,
            policyUrl:
              "https://developer.android.com/about/versions/12/behavior-changes-12#exported",
          });
        }
      }
    }

    // foreground service type required (API 34+). Only a service that calls
    // startForeground() needs a type, and the manifest cannot show which ones do;
    // library services (Firebase, WorkManager, ...) are usually background or bound.
    // So warn once, only when the app requests FOREGROUND_SERVICE and no service
    // declares any type at all.
    if (manifest.targetSdk >= 34) {
      const hasFgsPerm = manifest.permissions.includes("android.permission.FOREGROUND_SERVICE");
      const anyTyped = manifest.services.some((s) => s.foregroundServiceType);
      if (hasFgsPerm && !anyTyped && manifest.services.length > 0) {
        const typedPerms = manifest.permissions
          .filter((p) => p.startsWith("android.permission.FOREGROUND_SERVICE_"))
          .map((p) => p.replace("android.permission.", ""));
        findings.push({
          scanner: "manifest",
          ruleId: "foreground-service-type-missing",
          severity: "warning",
          title: "No service declares a foregroundServiceType",
          message:
            `The app requests FOREGROUND_SERVICE${typedPerms.length > 0 ? ` (and ${typedPerms.join(", ")})` : ""} but none of its ${manifest.services.length} services declares android:foregroundServiceType. ` +
            "On API 34+, any service that calls startForeground() must declare a type or it crashes at runtime. Services that never run in the foreground do not need one.",
          suggestion:
            'Add android:foregroundServiceType to each service you start in the foreground (for example dataSync, mediaPlayback, location). If none do, remove the FOREGROUND_SERVICE permission or add this rule to "disabledRules".',
          policyUrl: "https://developer.android.com/about/versions/14/changes/fgs-types-required",
        });
      }
    }

    // April 2026 policy: Geofencing foreground service no longer approved
    const hasBackgroundLocation = manifest.permissions.includes(
      "android.permission.ACCESS_BACKGROUND_LOCATION",
    );
    if (hasBackgroundLocation) {
      for (const service of manifest.services) {
        const fst = service.foregroundServiceType;
        if (!fst) continue;
        const num = Number(fst);
        const hasLocation =
          fst.split("|").some((t) => t.trim() === "location") || (!isNaN(num) && (num & 0x8) !== 0);
        if (hasLocation) {
          findings.push({
            scanner: "manifest",
            ruleId: "geofencing-foreground-service",
            severity: "warning",
            title: `Possible geofencing via foreground service "${service.name}"`,
            message: `Service "${service.name}" uses foregroundServiceType "location" and the app declares ACCESS_BACKGROUND_LOCATION. Google Play no longer approves geofencing as a foreground service use case (sensitive-permissions policy announced April 15, 2026).`,
            suggestion:
              'If this service performs geofencing, migrate to the Geofencing API (LocationServices.getGeofencingClient) or WorkManager/AlarmManager. If this is legitimate background location tracking (navigation, fitness), suppress this rule via .preflightrc.json: "disabledRules": ["geofencing-foreground-service"].',
            policyUrl: "https://support.google.com/googleplay/android-developer/answer/16926792",
          });
        }
      }
    }

    // Exported components without permission protection
    const allComponents = [
      ...manifest.activities,
      ...manifest.services,
      ...manifest.receivers,
      ...manifest.providers,
    ];

    for (const comp of allComponents) {
      if (comp.exported !== true) continue;
      if (comp.permission) continue;

      // Skip main launcher activity (expected to be exported without permission)
      const isLauncher =
        comp.intentActions?.includes("android.intent.action.MAIN") &&
        comp.intentCategories?.includes("android.intent.category.LAUNCHER");
      if (isLauncher) continue;

      findings.push({
        scanner: "manifest",
        ruleId: "exported-no-permission",
        severity: "warning",
        title: `Exported component "${comp.name}" has no permission`,
        message: `"${comp.name}" is exported without an android:permission attribute. Any app on the device can access this component.`,
        suggestion: `Add android:permission to restrict access, or set android:exported="false" if external access is not needed.`,
        policyUrl: "https://developer.android.com/privacy-and-security/security-tips#components",
      });
    }

    // minSdkVersion advisory
    if (manifest.minSdk < 21) {
      findings.push({
        scanner: "manifest",
        ruleId: "minSdk-below-21",
        severity: "info",
        title: `minSdkVersion ${manifest.minSdk} is very low`,
        message: `minSdkVersion ${manifest.minSdk} means your app supports very old devices (pre-Lollipop). This limits split APK support and modern features.`,
        suggestion:
          "Consider raising minSdkVersion to 21 or higher to take advantage of modern Android features and better app size optimization.",
      });
    }

    return findings;
  },
};

/**
 * screenOrientation values Android 16+ ignores on large screens (Android 17
 * behavior page, ff-restrictions-ignored). Values not listed there, such as
 * nosensor or locked, are left alone rather than guessed.
 */
const IGNORED_ORIENTATIONS = new Set([
  "portrait",
  "reversePortrait",
  "sensorPortrait",
  "userPortrait",
  "landscape",
  "reverseLandscape",
  "sensorLandscape",
  "userLandscape",
]);

const OPT_OUT_PROPERTY = ADAPTIVE_QUALITY.restrictionsOptOutProperty.replace("android.window.", "");
/** Android 16 introduced the ignored restrictions together with the temporary opt-out. */
const ANDROID_16_API = 36;
const MAX_LISTED_ACTIVITIES = 5;

/** What an activity restricts on large screens, e.g. ["screenOrientation=portrait"]. */
function activityRestrictions(a: ManifestComponent, appResizeable?: boolean): string[] {
  const found: string[] = [];
  if (a.screenOrientation && IGNORED_ORIENTATIONS.has(a.screenOrientation)) {
    found.push(`screenOrientation=${a.screenOrientation}`);
  }
  if (a.resizeableActivity === false) found.push("resizeableActivity=false");
  else if (a.resizeableActivity === undefined && appResizeable === false) {
    found.push("resizeableActivity=false, from <application>");
  }
  if (a.minAspectRatio !== undefined) found.push(`minAspectRatio=${a.minAspectRatio}`);
  if (a.maxAspectRatio !== undefined) found.push(`maxAspectRatio=${a.maxAspectRatio}`);
  return found;
}

/**
 * Activities whose orientation, resizability or aspect ratio limits Android
 * ignores on displays 600dp and wider: from API 36 with a temporary opt-out,
 * from API 37 (required by Google Play from August 2027) without one. Games
 * are exempt by android:appCategory.
 */
function largeScreenRestrictionsFinding(manifest: ParsedManifest): PreflightFinding | undefined {
  if (manifest.appCategory === "game") return undefined;
  const restricted = manifest.activities
    .map((a) => ({
      activity: a,
      restrictions: activityRestrictions(a, manifest.resizeableActivity),
    }))
    .filter((r) => r.restrictions.length > 0);
  if (restricted.length === 0) return undefined;

  const listed = restricted
    .slice(0, MAX_LISTED_ACTIVITIES)
    .map((r) => `${r.activity.name} (${r.restrictions.join(", ")})`)
    .join("; ");
  const more =
    restricted.length > MAX_LISTED_ACTIVITIES
      ? ` and ${restricted.length - MAX_LISTED_ACTIVITIES} more`
      : "";
  const optedOut =
    manifest.allowRestrictedResizability === true ||
    restricted.some((r) => r.activity.allowRestrictedResizability === true);
  const nextApi = ADAPTIVE_QUALITY.targetApiLevel;
  const target = manifest.targetSdk;

  let status: string;
  if (target >= nextApi) {
    status = `Your app targets API ${target}, so Android ignores them on these screens.`;
    if (optedOut) status += ` The ${OPT_OUT_PROPERTY} opt-out has no effect at API ${nextApi}.`;
  } else if (target >= ANDROID_16_API) {
    status = optedOut
      ? `Your app targets API ${target} and opts out with ${OPT_OUT_PROPERTY}, which stops working at API ${nextApi}, required by Google Play from ${ADAPTIVE_QUALITY.targetApiLabel}.`
      : `Your app targets API ${target}, so Android 16 and later already ignore them on these screens.`;
  } else {
    status = `Once you target API ${ANDROID_16_API} (Android 16) Android ignores them on these screens, and from API ${nextApi}, required by Google Play from ${ADAPTIVE_QUALITY.targetApiLabel}, there is no opt-out.`;
  }

  const count = restricted.length;
  return {
    scanner: "manifest",
    ruleId: "large-screen-restrictions-ignored",
    severity: "info",
    title: `Large screens ignore the orientation or resizability limits of ${count} ${count === 1 ? "activity" : "activities"}`,
    message: `On displays whose smallest width is 600dp or more (tablets, unfolded foldables), Android ignores orientation, resizability and aspect ratio limits. Affected: ${listed}${more}. ${status}`,
    suggestion: `Make these screens work at any size and orientation, then test them on a foldable and a tablet emulator. Activities that come from libraries count too. Google Play's Tier 3 adaptive quality standard applies on foldables from ${ADAPTIVE_QUALITY.appsTier3Label}.`,
    policyUrl: ADAPTIVE_QUALITY.restrictionsIgnoredUrl,
  };
}
