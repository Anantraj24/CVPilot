import { Hono } from "hono";
export type Env = { DB: D1Database; APP_ENV: string; APP_ORIGIN: string };
const app = new Hono<{ Bindings: Env }>();
app.get("/api/v1/health", (c) =>
  c.json({ status: "ok", version: 1, service: "cvpilot" }),
);
app.all("/api/*", (c) =>
  c.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "Route not found.",
        requestId: crypto.randomUUID(),
      },
    },
    404,
  ),
);
export default app;
