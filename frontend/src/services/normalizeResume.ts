import {
  emptyResume,
  newItem,
  type Resume,
  type SectionName,
  sectionNames,
} from "../../../shared/resume";
import { findSkills } from "../../../shared/skills";

const headings: Record<string, SectionName | "summary" | "skills"> = {
  summary: "summary",
  "professional summary": "summary",
  objective: "summary",
  profile: "summary",
  skills: "skills",
  "technical skills": "skills",
  experience: "experience",
  "work experience": "experience",
  education: "education",
  projects: "projects",
  "university projects": "projects",
  certifications: "certifications",
  certificates: "certifications",
  awards: "awards",
  languages: "languages",
};
export function normalizeResume(text: string): Resume {
  const resume = emptyResume();
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  resume.basics.name = lines[0]?.slice(0, 150) ?? "";
  resume.basics.email =
    text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  resume.basics.phone =
    text.match(/\+?\d[\d ()-]{8,}\d/)?.[0]?.slice(0, 80) ?? "";
  resume.skills = findSkills(text).map((s) => s.name);
  let section: SectionName | "summary" | "skills" | undefined;
  for (const line of lines.slice(1)) {
    const heading = headings[line.replace(/:$/, "").toLowerCase()];
    if (heading) {
      section = heading;
      continue;
    }
    if (section === "summary")
      resume.summary = [resume.summary, line]
        .filter(Boolean)
        .join(" ")
        .slice(0, 5000);
    else if (
      section &&
      section !== "skills" &&
      sectionNames.includes(section)
    ) {
      const items = resume[section];
      if (/^[-•*]/.test(line) && items.length)
        items[items.length - 1].bullets.push(
          line.replace(/^[-•*]\s*/, "").slice(0, 2000),
        );
      else {
        const item = newItem(items.length);
        item.title = line.slice(0, 200);
        item.source = line.slice(0, 4000);
        item.confidence = 0.6;
        items.push(item);
      }
    }
  }
  return resume;
}
