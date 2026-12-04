import { describe, it, expect } from "vitest";
import {
  DEVELOPER_VERIFICATION,
  daysUntil,
  verificationPhase,
  describeVerificationDeadline,
} from "../src/developer-verification.js";

const at = (iso: string) => new Date(iso).getTime();

describe("developer verification timeline", () => {
  it("counts whole days up to a date, rounding up", () => {
    expect(daysUntil(new Date("2027-03-01"), at("2027-02-28T12:00:00Z"))).toBe(1);
    expect(daysUntil(new Date("2027-03-01"), at("2027-03-02T00:00:00Z"))).toBe(-1);
  });

  it("moves through regional, global and past-deadline phases", () => {
    expect(verificationPhase(at("2026-09-01T00:00:00Z"))).toBe("before-enforcement");
    expect(verificationPhase(at("2026-12-04T00:00:00Z"))).toBe("register-by");
    expect(verificationPhase(at("2027-03-02T00:00:00Z"))).toBe("rollout-under-way");
  });

  it("names the regions and days left before enforcement", () => {
    expect(describeVerificationDeadline(at("2026-09-20T00:00:00Z"))).toBe(
      "Enforcement begins September 30, 2026 (10 days, BR/ID/SG/TH)",
    );
  });

  it("gives the March 1, 2027 registration date during the global rollout", () => {
    const line = describeVerificationDeadline(at("2027-02-19T00:00:00Z"));
    expect(line).toContain("Enforced since September 30, 2026 (BR/ID/SG/TH).");
    expect(line).toContain("register every app by March 1, 2027 (10 days)");
  });

  it("stops quoting a passed registration date after March 1, 2027", () => {
    const line = describeVerificationDeadline(at("2027-03-10T00:00:00Z"));
    expect(line).not.toContain("by March 1, 2027");
    expect(line).toContain("Global rollout under way");
  });

  it("keeps the timeline sentence in step with the dates", () => {
    expect(DEVELOPER_VERIFICATION.timeline).toContain("September 30, 2026");
    expect(DEVELOPER_VERIFICATION.timeline).toContain("January 2027");
    expect(DEVELOPER_VERIFICATION.timeline).toContain("March 1, 2027");
  });
});
