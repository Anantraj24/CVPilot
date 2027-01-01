import { sectionNames, type Resume } from "../../../shared/resume";
import { downloadFile } from "../storage/workspace";
const labels: Record<(typeof sectionNames)[number], string> = {
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  certifications: "Certifications",
  awards: "Awards",
  languages: "Languages",
  customSections: "Additional",
};
export function exportName(resume: Resume) {
  return (
    (resume.basics.name
      .trim()
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/^_|_$/g, "") || "Resume") + "_CVPilot"
  );
}
export async function exportDocx(resume: Resume) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } =
    await import("docx");
  const paragraphs = [
    new Paragraph({ text: resume.basics.name, heading: HeadingLevel.TITLE }),
    new Paragraph(
      [
        resume.basics.email,
        resume.basics.phone,
        resume.basics.location,
        ...resume.basics.links,
      ]
        .filter(Boolean)
        .join(" | "),
    ),
    ...(resume.summary
      ? [
          new Paragraph({ text: "Summary", heading: HeadingLevel.HEADING_2 }),
          new Paragraph(resume.summary),
        ]
      : []),
    ...(resume.skills.length
      ? [
          new Paragraph({ text: "Skills", heading: HeadingLevel.HEADING_2 }),
          new Paragraph(resume.skills.join(", ")),
        ]
      : []),
    ...sectionNames.flatMap((key) =>
      resume[key].length
        ? [
            new Paragraph({
              text: labels[key],
              heading: HeadingLevel.HEADING_2,
            }),
            ...resume[key].flatMap((item) => [
              new Paragraph({
                children: [
                  new TextRun({ text: item.title, bold: true }),
                  new TextRun(
                    [item.subtitle, item.dates]
                      .filter(Boolean)
                      .map((s) => " | " + s)
                      .join(""),
                  ),
                ],
              }),
              ...item.bullets.map(
                (b) => new Paragraph({ text: b, bullet: { level: 0 } }),
              ),
            ]),
          ]
        : [],
    ),
  ];
  const blob = await Packer.toBlob(
    new Document({ sections: [{ children: paragraphs }] }),
  );
  downloadFile(blob, exportName(resume) + ".docx");
}
export { labels };
