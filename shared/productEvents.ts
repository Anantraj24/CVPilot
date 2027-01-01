import { z } from "zod";

// Fixed vocabulary only: never include resume text, job text or identifiers.
export const productEventSchema = z.enum([
  "workspace_activated",
  "resume_imported",
  "match_saved",
  "suggestion_helpful",
  "suggestion_not_helpful",
]);
export type ProductEvent = z.infer<typeof productEventSchema>;
