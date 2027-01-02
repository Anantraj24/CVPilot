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
// Keep extracted dates verbatim; do not infer missing months or years.
const datePart =
  "(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+)?(?:19|20)\\d{2}";
const dateRange = new RegExp(
  "(" + datePart + ")\\s*[-–—]\\s*(" + datePart + "|present|current|now)",
  "i",
);

function splitEntryDate(line: string) {
  const match = dateRange.exec(line);
  if (!match) return { title: line, dates: "" };
  const rest = (
    line.slice(0, match.index) + line.slice(match.index + match[0].length)
  )
    .replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, "")
    .trim();
  return { title: rest, dates: match[0].slice(0, 100) };
}

export function normalizeResume(text: string): Resume {
  const resume = emptyResume();
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  resume.basics.name = lines[0]?.slice(0, 150) ?? "";
  resume.basics.email =
    text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const contactLines = lines.slice(1, 9);
  const firstHeading = contactLines.findIndex(
    (line) => !!headings[line.replace(/:$/, "").toLowerCase()],
  );
  const contact = contactLines
    .slice(0, firstHeading < 0 ? contactLines.length : firstHeading)
    .join(" ");
  resume.basics.phone =
    (contact.match(/\+?\d[\d ()-]{8,}\d/g) ?? [])
      .find((value) => {
        const digits = value.replace(/\D/g, "").length;
        return digits >= 10 && digits <= 15;
      })
      ?.slice(0, 80) ?? "";
  resume.basics.links = [
    ...new Set(
      (contact.match(/https?:\/\/[^\s<>]+/gi) ?? []).map((url) =>
        url.replace(/[.,;)]+$/, "").slice(0, 300),
      ),
    ),
  ].slice(0, 8);
  resume.skills = findSkills(text)
    .map((s) => s.name)
    .slice(0, 300);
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
      if (/^[-•*]/.test(line) && items.length) {
        const bullets = items[items.length - 1].bullets;
        if (bullets.length < 30)
          bullets.push(line.replace(/^[-•*]\s*/, "").slice(0, 2000));
      } else {
        const { title, dates } = splitEntryDate(line);
        if (!title && dates && items.length && !items[items.length - 1].dates) {
          items[items.length - 1].dates = dates;
          continue;
        }
        if (items.length >= 100) continue;
        const item = newItem(items.length);
        item.title = title.slice(0, 200);
        item.dates = dates;
        item.source = line.slice(0, 4000);
        item.confidence = dates ? 0.7 : 0.6;
        items.push(item);
      }
    }
  }
  return resume;
}
