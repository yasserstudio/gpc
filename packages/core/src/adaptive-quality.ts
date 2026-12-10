/**
 * Google Play's adaptive quality and target API 37 timeline, in one place.
 *
 * Sources (both published Nov 18, 2026, read 2026-12-10):
 * - Apps: developer.android.com/blog/posts/google-play-adaptive-quality-standards
 *   "Starting April 2027, apps on Google Play will need to meet at least Tier 3 of the
 *   Android adaptive app quality guidelines for foldables"; 3 foldable + 2 phone
 *   screenshots from April 2027; "August 2027 - New and updated apps are required to
 *   target API level 37 (Android 17)". Google gives months, not days: never invent one.
 * - Games: developer.android.com/blog/posts/elevating-game-quality-foldables-large-screens-google-play
 *   3 foldable + 1 phone screenshot from April 2027; Tier 3 (Ready) for large screens
 *   and foldables from August 2027.
 */

const APPS_LABEL = "April 2027";
const GAMES_LABEL = "August 2027";
const TARGET_API_LABEL = "August 2027";

export const ADAPTIVE_QUALITY = {
  appsTier3Label: APPS_LABEL,
  gamesTier3Label: GAMES_LABEL,
  screenshotsLabel: APPS_LABEL,
  targetApiLevel: 37,
  targetApiLabel: TARGET_API_LABEL,
  appsAnnouncementUrl:
    "https://developer.android.com/blog/posts/google-play-adaptive-quality-standards",
  gamesAnnouncementUrl:
    "https://developer.android.com/blog/posts/elevating-game-quality-foldables-large-screens-google-play",
  tier3GuidelinesUrl:
    "https://developer.android.com/docs/quality-guidelines/adaptive-app-quality/tier-3",
  screenshotsHelpUrl: "https://support.google.com/googleplay/android-developer/answer/9866151",
  /** Android 17: orientation, resizability and aspect ratio restrictions ignored on sw600dp+. */
  /** Android 16's temporary opt-out from the ignored restrictions; no effect at API 37. */
  restrictionsOptOutProperty: "android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY",
  restrictionsIgnoredUrl:
    "https://developer.android.com/about/versions/17/changes/ff-restrictions-ignored",
} as const;
