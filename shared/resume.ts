import { z } from "zod";

export const itemSchema = z.object({
  id: z.string().min(1),
  position: z.number().int().nonnegative(),
  title: z.string().max(200),
  subtitle: z.string().max(200),
  dates: z.string().max(100),
  bullets: z.array(z.string().max(2000)).max(30),
  confidence: z.number().min(0).max(1).optional(),
  source: z.string().max(4000).optional(),
});
export const sectionNames = [
  "experience",
  "education",
  "projects",
  "certifications",
  "awards",
  "languages",
  "customSections",
] as const;
export type SectionName = (typeof sectionNames)[number];
export const resumeSchema = z.object({
  schemaVersion: z.literal("1"),
  basics: z.object({
    name: z.string().max(150),
    email: z.string().max(200),
    phone: z.string().max(80),
    location: z.string().max(150),
    links: z.array(z.string().max(300)).max(8),
  }),
  summary: z.string().max(5000),
  skills: z.array(z.string().max(100)).max(300),
  experience: z.array(itemSchema).max(100),
  education: z.array(itemSchema).max(100),
  projects: z.array(itemSchema).max(100),
  certifications: z.array(itemSchema).max(100),
  awards: z.array(itemSchema).max(100),
  languages: z.array(itemSchema).max(100),
  customSections: z.array(itemSchema).max(100),
  settings: z.object({
    template: z.enum(["classic", "modern"]),
    compact: z.boolean(),
  }),
});
export type Resume = z.infer<typeof resumeSchema>;
export type ResumeItem = z.infer<typeof itemSchema>;
export function emptyResume(): Resume {
  return {
    schemaVersion: "1",
    basics: { name: "", email: "", phone: "", location: "", links: [] },
    summary: "",
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    awards: [],
    languages: [],
    customSections: [],
    settings: { template: "classic", compact: false },
  };
}
export function newItem(position: number): ResumeItem {
  return {
    id: crypto.randomUUID(),
    position,
    title: "",
    subtitle: "",
    dates: "",
    bullets: [],
  };
}
const legacyResumeSchema = resumeSchema
  .omit({ schemaVersion: true })
  .partial()
  .strict()
  .extend({ schemaVersion: z.literal("0") });
export function migrateResume(input: unknown): unknown {
  if (
    typeof input === "object" &&
    input !== null &&
    "schemaVersion" in input &&
    input.schemaVersion === "0"
  ) {
    const legacy = legacyResumeSchema.parse(input);
    return { ...emptyResume(), ...legacy, schemaVersion: "1" };
  }
  return input;
}
export function readResume(input: unknown): Resume {
  input = migrateResume(input);
  if (typeof input !== "object" || input === null)
    throw new Error("Invalid resume document.");
  const value = input as Record<string, unknown>;
  if (value.schemaVersion !== "1")
    throw new Error("Unsupported resume version.");
  return resumeSchema.parse(input);
}
export function resumeText(r: Resume): string {
  return [
    r.basics.name,
    r.summary,
    ...r.skills,
    ...sectionNames.flatMap((k) =>
      r[k].flatMap((i) => [i.title, i.subtitle, i.dates, ...i.bullets]),
    ),
  ].join("\n");
}
