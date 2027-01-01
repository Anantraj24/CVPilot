import { z } from "zod";
import { findSkills } from "./skills";
export const jobInputSchema = z.object({
  company: z.string().max(150),
  title: z.string().max(150),
  location: z.string().max(150),
  description: z.string().min(30).max(30000),
});
export type JobInput = z.infer<typeof jobInputSchema>;
export type Requirement = {
  text: string;
  kind: "required" | "preferred" | "responsibility" | "context";
  skills: string[];
};
export function cleanJob(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}
export function extractRequirements(text: string): Requirement[] {
  return cleanJob(text)
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-•*\s]+/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const kind = /preferred|nice.to have|bonus|desirable/i.test(line)
        ? "preferred"
        : /responsibilit|you will|develop|build|maintain|collaborate/i.test(
              line,
            )
          ? "responsibility"
          : /required|must|experience|knowledge|proficien|skill|qualificat/i.test(
                line,
              )
            ? "required"
            : "context";
      return { text: line, kind, skills: findSkills(line).map((s) => s.name) };
    });
}
export async function jobChecksum(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(cleanJob(text).toLowerCase()),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
