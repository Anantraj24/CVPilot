import { describe, expect, it } from "vitest";
import { emptyResume, readResume } from "../shared/resume";
import { findSkills, normalizeSkill } from "../shared/skills";
import { extractRequirements, jobChecksum } from "../shared/jobs";
import { analyze } from "../shared/scoring";
describe("domain boundaries", () => {
  it("rejects unknown schemas", () =>
    expect(() => readResume({ schemaVersion: "99" })).toThrow());
  it("normalizes aliases without matching Java inside JavaScript or C inside words", () => {
    expect(normalizeSkill("ReactJS")).toBe("React");
    expect(
      findSkills("JavaScript and React.js, collaboration").map((s) => s.name),
    ).toEqual(["JavaScript", "React"]);
  });
  it("extracts required and preferred evidence", () => {
    expect(
      extractRequirements("Python required\nReact preferred").map(
        (r) => r.kind,
      ),
    ).toEqual(["required", "preferred"]);
  });
  it("normalizes checksums", async () =>
    expect(await jobChecksum(" React  required ")).toBe(
      await jobChecksum("react required"),
    ));
  it("scores repeatably within bounds without inventing skills", () => {
    const r = emptyResume();
    r.skills = ["React"];
    const a = analyze(r, "React required. Python required.");
    expect(a).toEqual(analyze(r, "React required. Python required."));
    expect(a.score).toBeGreaterThanOrEqual(0);
    expect(a.score).toBeLessThanOrEqual(100);
    expect(a.missing).toContain("Python");
    expect(a.matched).toContain("React");
  });
});
