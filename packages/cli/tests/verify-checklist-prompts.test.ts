import { describe, it, expect } from "vitest";
import { buildChecklist } from "@gpc-cli/core";
import { checklistManualSteps } from "../src/commands/verify.js";

describe("verify checklist prompts", () => {
  it("asks one question per manual checklist item, in checklist order", () => {
    const manualIds = buildChecklist({ authenticated: true })
      .items.filter((i) => i.status === "cannot-detect")
      .map((i) => i.id);
    expect(checklistManualSteps().map((s) => s.id)).toEqual(manualIds);
  });

  it("asks about the April 2027 adaptive quality and foldable screenshot requirements", () => {
    const steps = checklistManualSteps();
    expect(steps.find((s) => s.id === "adaptive-quality-tier3")?.question).toContain("Tier 3");
    expect(steps.find((s) => s.id === "foldable-screenshots")?.question).toContain("foldable");
  });

  it("asks about the February 1, 2027 trader status declaration", () => {
    const question = checklistManualSteps().find(
      (s) => s.id === "trader-status-declared",
    )?.question;
    expect(question).toContain("trader status");
    expect(question).toContain("February 1, 2027");
  });
});
