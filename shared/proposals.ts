import { z } from "zod";
export const operationSchema = z.object({
  operation: z.literal("replace"),
  sectionId: z.enum(["summary", "experience", "projects"]),
  itemId: z.string().optional(),
  fieldPath: z.string().max(80),
  originalValue: z.string().max(3000),
  proposedValue: z.string().min(1).max(3000),
  reason: z.string().max(300),
  evidenceIds: z.array(z.string().max(100)).max(10),
  requiresFactConfirmation: z.literal(true),
});
export type ResumeOperation = z.infer<typeof operationSchema>;
const tokens = (s: string): string[] =>
  s.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|\d+(?:\.\d+)?%?/g) ?? [];
export function validateRewrite(original: string, proposed: string): boolean {
  const source = new Set(tokens(original));
  const allowed = new Set([
    "a",
    "an",
    "the",
    "and",
    "to",
    "of",
    "for",
    "with",
    "in",
    "on",
    "by",
    "using",
  ]);
  const proposedTokens = tokens(proposed);
  if (
    !proposedTokens.length ||
    proposedTokens.some((t) => !source.has(t) && !allowed.has(t))
  )
    return false;
  const protectedWords = tokens(original).filter(
    (t) =>
      /\d/.test(t) || ["not", "no", "never", "without", "only"].includes(t),
  );
  return protectedWords.every((t) => proposedTokens.includes(t));
}
export function tidyText(text: string): string {
  return text
    .replace(/^\s*[-•*]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}
