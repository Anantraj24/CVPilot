import { describe, expect, it } from "vitest";
import { emptyResume, newItem, readResume, resumeText } from "../shared/resume";
import { analyze } from "../shared/scoring";
describe("scoring and schema boundaries", () => {
  it("validates malformed documents and migrates the declared legacy format", () => {
    expect(() => readResume(null)).toThrow("Invalid resume");
    expect(() => readResume("bad")).toThrow("Invalid resume");
    expect(() => readResume({})).toThrow("Unsupported");
    expect(
      readResume({ schemaVersion: "0", summary: "Existing text" }),
    ).toEqual({ ...emptyResume(), summary: "Existing text" });
    expect(() =>
      readResume({ schemaVersion: "0", unknownField: "do not discard" }),
    ).toThrow();
    expect(readResume(emptyResume())).toEqual(emptyResume());
  });
  it("handles empty and punctuation-only inputs", () => {
    const r = emptyResume();
    const result = analyze(r, "!!!", "student");
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBe("low");
    expect(result.findings).toHaveLength(7);
  });
  it("uses evidence, required weights and career stage without exceeding bounds", () => {
    const r = emptyResume();
    r.basics.name = "Example";
    r.basics.email = "example@example.test";
    r.summary = "React Python SQL Docker developer";
    r.skills = ["React", "Python", "SQL", "Docker"];
    r.education = [{ ...newItem(0), title: "Computer Science" }];
    r.projects = [
      {
        ...newItem(0),
        title: "React project",
        bullets: [
          "Built a Python service",
          "Reduced latency by 20%",
          "Implemented SQL storage",
        ],
      },
    ];
    const description =
      "React and Python required. SQL and Docker preferred. Build a Python service.";
    const result = analyze(r, description, "student");
    expect(result.confidence).toBe("moderate");
    expect(result.missing).toEqual([]);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.findings[0].score).toBe(25);
    expect(result.findings[4].score).toBe(10);
    expect(resumeText(r)).toContain("Built a Python service");
    for (const stage of ["student", "job-seeker", "professional"] as const) {
      const a = analyze(r, description, stage);
      expect(a.stage).toBe(stage);
      expect(a).toEqual(analyze(r, description, stage));
    }
  });
  it("handles long text and missing required skills", () => {
    const r = emptyResume();
    r.summary = Array(40).fill("documentation").join(" ");
    const result = analyze(
      r,
      "Python required. React preferred. Build documentation.",
      "professional",
    );
    expect(result.missing).toEqual(
      ["React", "Python"].sort(
        (a, b) =>
          ["Python", "React"].indexOf(a) - ["Python", "React"].indexOf(b),
      ),
    );
    expect(result.findings[6].score).toBeLessThan(5);
  });
});
