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

it("extracts explicit date ranges and contact links without treating years as phone numbers", () => {
  const result = normalizeResume(
    "Example Candidate\nhttps://github.com/example\nExperience\nDeveloper | Jan 2022 – Present\n- Built APIs\nEducation\nUniversity\n2020 - 2024",
  );
  expect(result.basics.links).toEqual(["https://github.com/example"]);
  expect(result.basics.phone).toBe("");
  expect(result.experience[0]).toMatchObject({
    title: "Developer",
    dates: "Jan 2022 – Present",
    bullets: ["Built APIs"],
  });
  expect(result.education[0]).toMatchObject({
    title: "University",
    dates: "2020 - 2024",
  });
});

it("keeps omitted sections empty in a sparse student resume fixture", () => {
  const result = normalizeResume(
    "Example Student\nstudent@example.test\nEducation\nExample University | 2024 - 2028\nProjects\nCourse Scheduler\n- Built a React timetable\nSkills\nReact, SQL",
  );
  expect(result.education[0]).toMatchObject({
    title: "Example University",
    dates: "2024 - 2028",
  });
  expect(result.projects[0]).toMatchObject({
    title: "Course Scheduler",
    bullets: ["Built a React timetable"],
  });
  expect(result.experience).toEqual([]);
  expect(result.certifications).toEqual([]);
  expect(result.awards).toEqual([]);
  expect(result.summary).toBe("");
});
