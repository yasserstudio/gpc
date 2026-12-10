import { ADAPTIVE_QUALITY } from "./adaptive-quality.js";
import { DEVELOPER_VERIFICATION } from "./developer-verification.js";
import { TRADER_STATUS } from "./trader-status.js";

export interface ChecklistItem {
  id: string;
  title: string;
  status: "done" | "action-needed" | "cannot-detect";
  detail?: string;
  actionUrl?: string;
}

export interface ChecklistResult {
  items: ChecklistItem[];
  completed: number;
  total: number;
}

export interface ChecklistInput {
  authenticated: boolean;
  accountEmail?: string;
  appAccessible?: boolean;
  bundleCount?: number;
  hasGeneratedApks?: boolean;
  interactiveAnswers?: Record<string, boolean>;
}

const PLAY_CONSOLE_SETTINGS = "https://play.google.com/console/developers/settings";
const VERIFICATION_PAGE = "https://developer.android.com/developer-verification";
const PLAY_APP_SIGNING = "https://support.google.com/googleplay/android-developer/answer/9842756";
const QUALITY_REQUIREMENTS_ANNOUNCEMENT =
  "https://android-developers.googleblog.com/2026/08/app-quality-memory-optimization-secure-onboarding.html";
const RESTORE_CREDENTIALS_DOCS =
  "https://developer.android.com/identity/sign-in/restore-credentials";

export function buildChecklist(input: ChecklistInput): ChecklistResult {
  const items: ChecklistItem[] = [];
  const answers = input.interactiveAnswers ?? {};

  items.push({
    id: "account-active",
    title: "Play Console account active",
    status: input.authenticated ? "done" : "action-needed",
    detail: input.authenticated
      ? `Authenticated as ${input.accountEmail ?? "unknown"}`
      : "Could not authenticate with Google Play",
    actionUrl: input.authenticated ? undefined : "https://play.google.com/console",
  });

  items.push(
    resolveManualStep(
      "identity-verified",
      "Identity verification complete",
      "Confirm your identity is verified under Developer Account in Play Console Settings",
      PLAY_CONSOLE_SETTINGS,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "enforcement-markets",
      "Verification enforcement timeline reviewed",
      `${DEVELOPER_VERIFICATION.timeline} Apps using Play App Signing are auto-registered.`,
      VERIFICATION_PAGE,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "auto-registration-reviewed",
      "Auto-registration results reviewed",
      "Check the registration status banner above your app list in Play Console",
      PLAY_CONSOLE_SETTINGS,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "all-apps-registered",
      "All Play apps registered in Play Console",
      "As of July 15, 2026, every app on your account must be registered in Play Console to meet Android developer verification requirements. Unregistered apps risk removal from Google Play. Apps using Play App Signing are auto-registered; register any others manually.",
      PLAY_CONSOLE_SETTINGS,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "trader-status-declared",
      "Trader status declared in Play Console",
      `Every developer must declare trader or non-trader status by ${TRADER_STATUS.declareByLabel}, wherever their apps are distributed, because Google Play becomes an online marketplace in the EEA and the UK on ${TRADER_STATUS.marketplaceFromLabel}. Developers who don't distribute in the EEA or the UK can declare as a non-trader. Declare it in Play Console under Manage account > Account details > About you; traders also confirm each app under Monitor and improve > Policy and programs > App content, and personal accounts add a contact phone number. Missing the deadline may lead to blocked app updates and removal from Google Play globally. From ${TRADER_STATUS.marketplaceFromLabel}, Google Play shows traders' contact details to users worldwide. Source: ${TRADER_STATUS.helpUrl}`,
      TRADER_STATUS.helpUrl,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "memory-quality-thresholds",
      "Memory quality requirements reviewed",
      "From February 15, 2027, apps and games must keep memory usage (anonymous RSS plus swap) and bitmap memory below Google Play's P90 thresholds on phones and tablets, and apps with more than 10 MB of DEX code (games: more than 50 MB) must reach at least 25% DEX code optimization coverage with R8 or another shrinker. Apps that miss them may face reduced visibility, update limits, or paused new installs. Review the dynamic memory metrics, out of memory crash filters, and DEX optimization insights in Play Console under Android vitals. Source: " +
        QUALITY_REQUIREMENTS_ANNOUNCEMENT,
      QUALITY_REQUIREMENTS_ANNOUNCEMENT,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "restore-credentials",
      "Zero-Tap Sign-In (Restore Credentials API) implemented",
      "Starting April 2027, apps that support user sign-in must restore the signed-in state when a user moves to a new Android device, using the Android Restore Credentials API, to keep full publishing capabilities and optimal Play Store visibility. Games are currently exempt. Adopt the Restore Credentials API in your sign-in flow. Source: " +
        QUALITY_REQUIREMENTS_ANNOUNCEMENT,
      RESTORE_CREDENTIALS_DOCS,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "adaptive-quality-tier3",
      "Adaptive quality (Tier 3) met on foldables",
      `Starting ${ADAPTIVE_QUALITY.appsTier3Label}, apps must meet at least Tier 3 (Adaptive ready) of the Android adaptive app quality guidelines on foldables: run full screen on all form factors and support basic external input devices. Apps that miss it will no longer be able to publish or update on Google Play, and may have reduced visibility. Games must meet Tier 3 for large screens and foldables from ${ADAPTIVE_QUALITY.gamesTier3Label}. New apps and updates must also target API level ${ADAPTIVE_QUALITY.targetApiLevel} (Android 17) from ${ADAPTIVE_QUALITY.targetApiLabel}, which removes the opt-out for orientation and resizability restrictions on large screens. Sources: ${ADAPTIVE_QUALITY.appsAnnouncementUrl} and ${ADAPTIVE_QUALITY.gamesAnnouncementUrl}`,
      ADAPTIVE_QUALITY.tier3GuidelinesUrl,
      answers,
    ),
  );

  items.push(
    resolveManualStep(
      "foldable-screenshots",
      "Foldable screenshots ready for the store listing",
      `Starting ${ADAPTIVE_QUALITY.screenshotsLabel}, new apps and updates must include 3 foldable screenshots in addition to the 2 phone screenshots. Games need at least 3 foldable screenshots plus 1 phone screenshot, in the game's primary orientation. Source: ${ADAPTIVE_QUALITY.appsAnnouncementUrl}`,
      ADAPTIVE_QUALITY.screenshotsHelpUrl,
      answers,
    ),
  );

  if (input.appAccessible !== undefined) {
    items.push({
      id: "app-accessible",
      title: "App accessible via API",
      status: input.appAccessible ? "done" : "action-needed",
      detail: input.appAccessible
        ? "App is reachable through the Play Developer API"
        : "Could not access app via API",
    });
  }

  if (input.bundleCount !== undefined) {
    items.push({
      id: "bundle-uploaded",
      title: "At least one bundle uploaded",
      status: input.bundleCount > 0 ? "done" : "action-needed",
      detail:
        input.bundleCount > 0
          ? `${input.bundleCount} bundle${input.bundleCount !== 1 ? "s" : ""} on file`
          : "No bundles found. Upload an AAB with: gpc publish",
    });
  }

  if (input.hasGeneratedApks !== undefined) {
    items.push({
      id: "play-app-signing",
      title: "Play App Signing enrolled",
      status: input.hasGeneratedApks ? "done" : "action-needed",
      detail: input.hasGeneratedApks
        ? "Google manages your app signing key"
        : "App may not be enrolled in Play App Signing",
      actionUrl: input.hasGeneratedApks ? undefined : PLAY_APP_SIGNING,
    });
  }

  items.push(
    resolveManualStep(
      "additional-keys",
      "Additional signing keys registered",
      "If you distribute outside Play with a different key, register it in Play Console",
      VERIFICATION_PAGE,
      answers,
    ),
  );

  const completed = items.filter((i) => i.status === "done").length;
  return { items, completed, total: items.length };
}

function resolveManualStep(
  id: string,
  title: string,
  detail: string,
  actionUrl: string,
  answers: Record<string, boolean>,
): ChecklistItem {
  if (id in answers) {
    return {
      id,
      title,
      status: answers[id] ? "done" : "action-needed",
      detail,
      actionUrl: answers[id] ? undefined : actionUrl,
    };
  }
  return { id, title, status: "cannot-detect", detail, actionUrl };
}

export function renderChecklistMarkdown(result: ChecklistResult, accountEmail: string): string {
  const lines: string[] = [
    "# Developer Verification Checklist",
    "",
    `Account: ${accountEmail}`,
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    `Progress: ${result.completed}/${result.total}`,
    "",
  ];

  for (const item of result.items) {
    const check = item.status === "done" ? "x" : " ";
    lines.push(`- [${check}] ${item.title}`);
    if (item.detail) lines.push(`  ${item.detail}`);
    if (item.actionUrl && item.status !== "done") lines.push(`  ${item.actionUrl}`);
  }

  lines.push("");
  return lines.join("\n");
}
