import { resumeText, type Resume } from "./resume";
import { extractRequirements } from "./jobs";
import { findSkills } from "./skills";
export const scoringVersion = "ats-readiness-v1";
export type Finding = {
  label: string;
  score: number;
  max: number;
  evidence: string[];
  action: string;
};
export type CareerStage = "student" | "job-seeker" | "professional";
export function analyze(
  resume: Resume,
  description: string,
  stage: CareerStage = "job-seeker",
) {
  const text = resumeText(resume);
  const requirements = extractRequirements(description);
  const wanted = [...new Set(requirements.flatMap((r) => r.skills))];
  const present = new Set(findSkills(text).map((s) => s.name));
  const matched = wanted.filter((s) => present.has(s));
  const missing = wanted.filter((s) => !present.has(s));
  const skillWeight = (skill: string) =>
    requirements.some((r) => r.kind === "required" && r.skills.includes(skill))
      ? 2
      : 1;
  const totalSkillWeight = wanted.reduce((n, s) => n + skillWeight(s), 0);
  const matchedSkillWeight = matched.reduce((n, s) => n + skillWeight(s), 0);
  const ratio = (n: number, d: number) => (d ? Math.min(1, n / d) : 0);
  const words = (s: string) =>
    [...new Set(s.toLowerCase().match(/\b[a-z]{4,}\b/g) ?? [])].filter(
      (w) =>
        ![
          "with",
          "that",
          "this",
          "your",
          "have",
          "will",
          "from",
          "into",
          "able",
          "work",
          "role",
          "team",
          "they",
          "their",
          "must",
          "will",
          "more",
          "than",
          "also",
        ].includes(w),
    );
  const resumeWords = new Set(words(text));
  const priorityText =
    stage === "student"
      ? [...resume.projects, ...resume.education, ...resume.experience]
          .flatMap((i) => [i.title, i.subtitle, ...i.bullets])
          .join(" ")
      : stage === "professional"
        ? resume.experience
            .flatMap((i) => [i.title, i.subtitle, ...i.bullets])
            .join(" ")
        : resume.summary +
          " " +
          resume.skills.join(" ") +
          " " +
          resume.experience.flatMap((i) => [i.title, ...i.bullets]).join(" ");
  const priorityWords = new Set(words(priorityText));
  const weightedOverlap = (list: string[]) => {
    const weight = (word: string) => (priorityWords.has(word) ? 2 : 1);
    return ratio(
      list.reduce((n, w) => n + (resumeWords.has(w) ? weight(w) : 0), 0),
      list.reduce((n, w) => n + weight(w), 0),
    );
  };
  const responsibility = words(
    requirements
      .filter((r) => r.kind === "responsibility")
      .map((r) => r.text)
      .join(" "),
  );
  const keywords = words(description);
  const overlap = (list: string[]) => list.filter((w) => resumeWords.has(w));
  const bullets = [...resume.experience, ...resume.projects]
    .flatMap((i) => i.bullets)
    .filter(Boolean);
  const strong = bullets.filter((b) =>
    /\b\d+(?:\.\d+)?%?|\b(built|implemented|designed|developed|led|improved|automated|created|reduced)\b/i.test(
      b,
    ),
  );
  const fields = [
    resume.basics.name,
    resume.basics.email,
    resume.summary,
    resume.skills.length,
    resume.education.length,
    resume.experience.length || resume.projects.length,
  ];
  const sentences = text.split(/[.!?\n]+/).filter((s) => s.trim());
  const concise = sentences.filter((s) => s.trim().split(/\s+/).length <= 30);
  const make = (
    label: string,
    max: number,
    fraction: number,
    evidence: string[],
    action: string,
  ): Finding => ({
    label,
    max,
    score: Math.round(max * fraction),
    evidence,
    action,
  });
  const findings = [
    make(
      "Skill coverage",
      25,
      ratio(matchedSkillWeight, totalSkillWeight),
      matched,
      missing.length
        ? "Add missing skills only if you have evidence: " + missing.join(", ")
        : "Keep relevant skills tied to projects.",
    ),
    make(
      "Responsibility alignment",
      20,
      weightedOverlap(responsibility),
      overlap(responsibility),
      "Describe relevant responsibilities in your experience or projects.",
    ),
    make(
      "Keyword coverage",
      15,
      weightedOverlap(keywords),
      overlap(keywords),
      "Use the job's terminology where it accurately describes your work.",
    ),
    make(
      "Achievement quality",
      15,
      ratio(strong.length, Math.max(3, bullets.length)),
      strong,
      "Use concrete action verbs and verified outcomes; do not invent metrics.",
    ),
    make(
      "Formatting safety",
      10,
      resume.basics.name && resume.basics.email ? 1 : 0.4,
      [resume.basics.name, resume.basics.email].filter(Boolean),
      "Include a name and email and use a single-column template.",
    ),
    make(
      "Completeness",
      10,
      ratio(fields.filter(Boolean).length, fields.length),
      [],
      "Complete missing sections relevant to your career stage.",
    ),
    make(
      "Readability",
      5,
      ratio(concise.length, sentences.length),
      [],
      "Split long sentences into concise bullets.",
    ),
  ];
  return {
    version: scoringVersion,
    stage,
    score: findings.reduce((n, f) => n + f.score, 0),
    confidence: wanted.length >= 4 && text.length > 150 ? "moderate" : "low",
    findings,
    matched,
    missing,
  };
}
export type Analysis = ReturnType<typeof analyze>;
