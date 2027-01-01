export type Env = {
  DB: D1Database;
  APP_ENV: string;
  APP_ORIGIN: string;
  BETTER_AUTH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  PUBLIC_TURNSTILE_SITE_KEY?: string;
  RATE_LIMIT_SECRET?: string;
  PUBLIC_LOCAL_AI_ENABLED?: string;
};
export type AppVariables = { userId: string; requestId: string };
