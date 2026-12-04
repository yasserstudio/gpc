/**
 * Google's Android developer verification timeline, in one place.
 *
 * Source: developer.android.com/developer-verification/guides/distributor-resources
 * (read 2026-12-04): enforcement began September 30, 2026 in four countries; the
 * global rollout starts in January 2027 with seven app stores and expands over
 * several months; Google asks developers to register their apps by March 1, 2027.
 */

const DAY_MS = 1000 * 60 * 60 * 24;

const ENFORCEMENT_LABEL = "September 30, 2026";
const GLOBAL_ROLLOUT_LABEL = "January 2027";
const REGISTER_BY_LABEL = "March 1, 2027";

export const DEVELOPER_VERIFICATION = {
  enforcementDate: new Date("2026-09-30"),
  /** The `verify --json` value; part of the stable output, never reformat it. */
  enforcementDateIso: "2026-09-30",
  enforcementLabel: ENFORCEMENT_LABEL,
  regions: ["Brazil", "Indonesia", "Singapore", "Thailand"],
  regionCodes: ["BR", "ID", "SG", "TH"],
  globalRolloutLabel: GLOBAL_ROLLOUT_LABEL,
  registerByDate: new Date("2027-03-01"),
  registerByLabel: REGISTER_BY_LABEL,
  timeline:
    `Enforcement began ${ENFORCEMENT_LABEL} in Brazil, Indonesia, Singapore, and Thailand. ` +
    `The global rollout starts in ${GLOBAL_ROLLOUT_LABEL} with seven app stores, Google Play among them, ` +
    `and expands over several months. Google asks every developer to verify their identity ` +
    `and register their apps by ${REGISTER_BY_LABEL}.`,
} as const;

export type VerificationPhase = "before-enforcement" | "register-by" | "rollout-under-way";

/** Whole days from `now` until `date`, rounded up (negative once it has passed). */
export function daysUntil(date: Date, now: number = Date.now()): number {
  return Math.ceil((date.getTime() - now) / DAY_MS);
}

export function verificationPhase(now: number = Date.now()): VerificationPhase {
  if (daysUntil(DEVELOPER_VERIFICATION.enforcementDate, now) > 0) return "before-enforcement";
  if (daysUntil(DEVELOPER_VERIFICATION.registerByDate, now) > 0) return "register-by";
  return "rollout-under-way";
}

/** One-line, time-aware status of the verification timeline. */
export function describeVerificationDeadline(now: number = Date.now()): string {
  const v = DEVELOPER_VERIFICATION;
  const codes = v.regionCodes.join("/");
  switch (verificationPhase(now)) {
    case "before-enforcement":
      return `Enforcement begins ${v.enforcementLabel} (${daysUntil(v.enforcementDate, now)} days, ${codes})`;
    case "register-by":
      return `Enforced since ${v.enforcementLabel} (${codes}). Global rollout from ${v.globalRolloutLabel}: register every app by ${v.registerByLabel} (${daysUntil(v.registerByDate, now)} days).`;
    case "rollout-under-way":
      return `Enforced since ${v.enforcementLabel} (${codes}). Global rollout under way since ${v.globalRolloutLabel}. Verify your account and make sure every app is registered.`;
  }
}
