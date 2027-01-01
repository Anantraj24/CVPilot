import type { Context } from "hono";
import type { AppVariables, Env } from "./types";
export class ApiError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 503,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function errorResponse(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  error: ApiError,
) {
  return c.json(
    {
      error: {
        code: error.code,
        message: error.message,
        requestId: c.get("requestId") || crypto.randomUUID(),
      },
    },
    error.status,
  );
}
export function notFound(): never {
  throw new ApiError(404, "NOT_FOUND", "The requested resource was not found.");
}
