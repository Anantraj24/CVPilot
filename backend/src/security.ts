import { ApiError } from "./errors";
import type { Env } from "./types";
export async function rateLimit(
  env: Env,
  key: string,
  max: number,
  windowMs: number,
) {
  const now = Date.now(),
    bucket = Math.floor(now / windowMs),
    expires = (bucket + 1) * windowMs;
  const row = await env.DB.prepare(
    "INSERT INTO rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
  )
    .bind(key + ":" + bucket, expires)
    .first<{ count: number }>();
  if (!row || row.count > max)
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please try again later.",
    );
}
export async function hashedIp(env: Env, ip: string) {
  if (!env.RATE_LIMIT_SECRET || env.RATE_LIMIT_SECRET.length < 32)
    throw new ApiError(
      503,
      "NOT_CONFIGURED",
      "Public feedback is not configured.",
    );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.RATE_LIMIT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(ip),
  );
  return Array.from(new Uint8Array(signature), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function verifyTurnstile(
  env: Env,
  token: string,
  fetcher: typeof fetch = fetch,
) {
  if (!env.TURNSTILE_SECRET_KEY || !env.APP_ORIGIN)
    throw new ApiError(
      503,
      "NOT_CONFIGURED",
      "Public feedback is not configured.",
    );
  const response = await fetcher(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(10000),
    },
  );
  let hostname: string;
  try {
    hostname = new URL(env.APP_ORIGIN).hostname;
  } catch {
    throw new ApiError(
      503,
      "NOT_CONFIGURED",
      "Public feedback is not configured.",
    );
  }
  const result: unknown = response.ok ? await response.json() : null;
  if (
    !result ||
    typeof result !== "object" ||
    !("success" in result) ||
    result.success !== true ||
    !("hostname" in result) ||
    result.hostname !== hostname ||
    !("action" in result) ||
    result.action !== "feedback"
  )
    throw new ApiError(
      400,
      "CHALLENGE_FAILED",
      "Verification failed. Please try again.",
    );
}
