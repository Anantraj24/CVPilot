import { describe, expect, it } from "vitest";
import {
  tidyText,
  validateRewrite,
  operationSchema,
} from "../shared/proposals";
describe("grounded proposals", () => {
  it("normalizes whitespace without creating facts", () =>
    expect(tidyText("  • Built  a tool  ")).toBe("Built a tool"));
  it("rejects new skills, changed metrics and missing negation", () => {
    expect(validateRewrite("Built a React tool", "Built a Python tool")).toBe(
      false,
    );
    expect(
      validateRewrite("Reduced latency by 20%", "Reduced latency by 30%"),
    ).toBe(false);
    expect(
      validateRewrite("Did not deploy the service", "Did deploy the service"),
    ).toBe(false);
    expect(validateRewrite("Built a React tool", "Built the React tool")).toBe(
      true,
    );
  });
  it("requires fact confirmation", () =>
    expect(
      operationSchema.safeParse({
        operation: "replace",
        sectionId: "summary",
        fieldPath: "summary",
        originalValue: "Built tools",
        proposedValue: "Built tools",
        reason: "Review",
        evidenceIds: ["summary"],
        requiresFactConfirmation: false,
      }).success,
    ).toBe(false));
});
