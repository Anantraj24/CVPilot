import { describe, expect, it } from "vitest";
import { normalizeResume } from "../frontend/src/services/normalizeResume";
import { resumeSchema } from "../shared/resume";

describe("deterministic import review", () => {
  it("preserves section text, source and contact details", () => {
    const result = normalizeResume(
      "Example Candidate\nexample@example.test\nSkills\nReact Python\nExperience\nDeveloper\n- Built an API\nProjects\nDemo\n- Tested a component",
    );
    expect(result.basics.email).toBe("example@example.test");
    expect(result.skills).toContain("React");
    expect(result.experience[0]).toMatchObject({
      title: "Developer",
      bullets: ["Built an API"],
      confidence: 0.6,
    });
    expect(result.projects[0].source).toBe("Demo");
    expect(resumeSchema.safeParse(result).success).toBe(true);
  });
  it("keeps missing sections empty and does not invent qualifications", () => {
    const result = normalizeResume("Example Candidate\nSkills\nSQL");
    expect(result.education).toEqual([]);
    expect(result.experience).toEqual([]);
    expect(result.skills).toContain("SQL");
    expect(resumeSchema.safeParse(result).success).toBe(true);
  });
  it("handles mixed column-like and malformed text without executing it", () => {
    const result = normalizeResume(
      "Example\r\nProjects\r\nProject A | Project B\r\n* <script>alert(1)</script>\r\n\u0000",
    );
    expect(result.projects[0].title).toBe("Project A | Project B");
    expect(result.projects[0].bullets[0]).toContain("<script>");
    expect(resumeSchema.safeParse(result).success).toBe(true);
  });
});
