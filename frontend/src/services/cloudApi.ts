import { z } from "zod";
import { resumeSchema } from "../../../shared/resume";
const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
});
const cloudResumeSchema = z.object({
  id: z.string(),
  title: z.string(),
  revision: z.number().int().positive(),
  content: resumeSchema,
});
export type CloudResume = z.infer<typeof cloudResumeSchema>;
export class CloudError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export async function api(
  path: string,
  method = "GET",
  data?: unknown,
  owner?: string,
): Promise<unknown> {
  const response = await fetch("/api/v1" + path, {
    method,
    credentials: "same-origin",
    headers: {
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
      ...(owner ? { "X-CVPilot-Account": owner } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const value: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = z
      .object({
        error: z.object({ message: z.string(), code: z.string().optional() }),
      })
      .safeParse(value);
    throw new CloudError(
      response.status,
      parsed.success
        ? parsed.data.error.message
        : "Cloud request failed. Please retry.",
      parsed.success ? parsed.data.error.code : undefined,
    );
  }
  return value;
}
export async function currentUser() {
  try {
    const result = z.object({ user: userSchema }).parse(await api("/me"));
    return result.user;
  } catch (e) {
    if (e instanceof CloudError && e.status === 401) return null;
    throw e;
  }
}
export async function fetchCloudResume(id: string, owner?: string) {
  return cloudResumeSchema.parse(
    await api("/resumes/" + encodeURIComponent(id), "GET", undefined, owner),
  );
}
export async function putCloudResume(input: {
  cloudId: string;
  owner: string;
  revision: number;
  title: string;
  content: z.infer<typeof resumeSchema>;
}) {
  const result =
    input.revision === 0
      ? await api(
          "/resumes",
          "POST",
          {
            clientId: input.cloudId,
            title: input.title,
            content: input.content,
          },
          input.owner,
        )
      : await api(
          "/resumes/" + encodeURIComponent(input.cloudId),
          "PATCH",
          {
            revision: input.revision,
            title: input.title,
            content: input.content,
            summary: "Workspace sync",
          },
          input.owner,
        );
  return cloudResumeSchema.parse(result);
}
export async function signInGoogle() {
  const response = await fetch("/api/auth/sign-in/social", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "google",
      callbackURL: location.origin + "/app/cloud",
    }),
  });
  const result = z
    .object({ url: z.string().url() })
    .safeParse(await response.json());
  if (!response.ok || !result.success)
    throw new Error("Google sign-in could not start.");
  const url = new URL(result.data.url);
  if (url.protocol !== "https:" || url.hostname !== "accounts.google.com")
    throw new Error("Unexpected sign-in destination.");
  location.assign(url.href);
}
export async function signOut() {
  const response = await fetch("/api/auth/sign-out", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  if (!response.ok) throw new Error("Sign-out failed. Please retry.");
}
