import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../../database/schema";
import { resumeSchema } from "../../shared/resume";
import { jobInputSchema } from "../../shared/jobs";
import { productEventSchema } from "../../shared/productEvents";
import { recordProductEvent } from "./services/productMetrics";
import { authConfigured, createAuth } from "./auth";
import { ApiError, errorResponse } from "./errors";
import { hashedIp, rateLimit, verifyTurnstile } from "./security";
import * as service from "./services/workspaceService";
import type { AppVariables, Env } from "./types";

type AppContext = { Bindings: Env; Variables: AppVariables };
type Ctx = Context<AppContext>;
export type UserResolver = (
  request: Request,
  env: Env,
) => Promise<string | null>;
const resolveSession: UserResolver = async (request, env) => {
  if (!authConfigured(env)) return null;
  const session = await createAuth(env).api.getSession({
    headers: request.headers,
  });
  return session?.user.id ?? null;
};
const title = z.string().trim().min(1).max(150);
const revision = z.number().int().positive();
const offset = (c: Ctx) => {
  const value = Number(c.req.query("offset") || 0);
  if (!Number.isInteger(value) || value < 0 || value > 10000)
    throw new ApiError(400, "INVALID_OFFSET", "Invalid page offset.");
  return value;
};
async function body<T>(c: Ctx, shape: z.ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await c.req.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Provide a valid JSON body.");
  }
  const result = shape.safeParse(json);
  if (!result.success)
    throw new ApiError(
      400,
      "INVALID_INPUT",
      "The request contains invalid fields.",
    );
  return result.data;
}
export function createApp(resolveUser: UserResolver = resolveSession) {
  const app = new Hono<AppContext>();
  app.use("*", async (c, next) => {
    c.set("requestId", crypto.randomUUID());
    await next();
    c.header("X-Request-Id", c.get("requestId"));
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "strict-origin-when-cross-origin");
    c.header("X-Frame-Options", "DENY");
    c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (c.req.path.startsWith("/api/")) c.header("Cache-Control", "no-store");
  });
  app.onError((error, c) => {
    const quota =
      /(?:D1|Worker|SQLITE_FULL).*(?:quota|exceeded|limit|full)|SQLITE_FULL/i.test(
        error.message,
      );
    return errorResponse(
      c,
      error instanceof ApiError
        ? error
        : quota
          ? new ApiError(
              503,
              "QUOTA_EXCEEDED",
              "Cloud storage or request quota is unavailable. Local editing remains available.",
            )
          : new ApiError(
              503,
              "SERVICE_UNAVAILABLE",
              "The service is temporarily unavailable. Please retry.",
            ),
    );
  });
  app.use(
    "/api/*",
    bodyLimit({
      maxSize: 1024 * 1024,
      onError: (c) =>
        errorResponse(
          c,
          new ApiError(413, "BODY_TOO_LARGE", "Request is too large."),
        ),
    }),
  );
  app.get("/api/v1/health", (c) =>
    c.json({ status: "ok", version: 1, service: "cvpilot" }),
  );
  app.get("/api/v1/config/public", (c) =>
    c.json({
      googleEnabled: authConfigured(c.env),
      turnstileSiteKey: c.env.PUBLIC_TURNSTILE_SITE_KEY || null,
      localAiEnabled: c.env.PUBLIC_LOCAL_AI_ENABLED === "true",
    }),
  );
  app.all("/api/auth/*", (c) => {
    if (!authConfigured(c.env))
      return errorResponse(
        c,
        new ApiError(
          503,
          "AUTH_NOT_CONFIGURED",
          "Google sign-in is not configured on this server.",
        ),
      );
    return createAuth(c.env).handler(c.req.raw);
  });
  app.post("/api/v1/feedback/public", async (c) => {
    const input = await body(
      c,
      z.object({
        category: z.enum(["bug", "suggestion", "other"]),
        message: z.string().trim().min(10).max(2000),
        token: z.string().min(1).max(2048),
      }),
    );
    const ip = c.req.header("CF-Connecting-IP") || "unknown";
    await rateLimit(c.env, "public:" + (await hashedIp(c.env, ip)), 5, 3600000);
    await verifyTurnstile(c.env, input.token);
    await drizzle(c.env.DB).insert(schema.feedback).values({
      id: crypto.randomUUID(),
      category: input.category,
      message: input.message,
      createdAt: Date.now(),
    });
    return c.json({ ok: true }, 201);
  });
  const protectedApi = new Hono<AppContext>();
  protectedApi.use("*", async (c, next) => {
    const userId = await resolveUser(c.req.raw, c.env);
    if (!userId)
      throw new ApiError(401, "UNAUTHORIZED", "Sign in to use cloud features.");
    const expectedOwner = c.req.header("X-CVPilot-Account");
    if (expectedOwner && expectedOwner !== userId)
      throw new ApiError(
        409,
        "ACCOUNT_CHANGED",
        "Your account changed. Sign in again.",
      );
    c.set("userId", userId);
    if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method)) {
      const origin = c.req.header("Origin");
      if (!origin || origin !== c.env.APP_ORIGIN)
        throw new ApiError(403, "BAD_ORIGIN", "Request origin is not allowed.");
      await rateLimit(c.env, "user:" + userId, 120, 60000);
      const ip = c.req.header("CF-Connecting-IP");
      if (ip && c.env.RATE_LIMIT_SECRET && c.env.RATE_LIMIT_SECRET.length >= 32)
        await rateLimit(
          c.env,
          "write-ip:" + (await hashedIp(c.env, ip)),
          300,
          60000,
        );
    }
    await next();
  });
  protectedApi.get("/me", async (c) => {
    const userId = c.get("userId"),
      db = drizzle(c.env.DB);
    const [user] = await db
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
      })
      .from(schema.user)
      .where(eq(schema.user.id, userId))
      .limit(1);
    if (!user) throw new ApiError(401, "UNAUTHORIZED", "Session expired.");
    const now = Date.now();
    await db
      .insert(schema.profiles)
      .values({
        userId,
        displayName: user.name,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    const [profile] = await db
      .select()
      .from(schema.profiles)
      .where(eq(schema.profiles.userId, userId));
    return c.json({ user, profile });
  });
  protectedApi.patch("/me/profile", async (c) => {
    const input = await body(
      c,
      z.object({
        displayName: z.string().max(80),
        careerStage: z.enum(["student", "job-seeker", "professional"]),
        targetRole: z.string().max(150),
        locale: z.enum(["en"]),
        theme: z.enum(["light", "dark", "system"]),
      }),
    );
    const now = Date.now(),
      userId = c.get("userId");
    await drizzle(c.env.DB)
      .insert(schema.profiles)
      .values({ userId, ...input, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({
        target: schema.profiles.userId,
        set: { ...input, updatedAt: now },
      });
    return c.json({ ok: true });
  });
  protectedApi.delete("/me", async (c) => {
    await body(c, z.object({ confirmation: z.literal("DELETE MY ACCOUNT") }));
    await service.deleteAccount(c.env, c.get("userId"));
    return c.json({ ok: true });
  });
  protectedApi.get("/resumes", async (c) =>
    c.json(await service.listResumes(c.env, c.get("userId"), offset(c))),
  );
  protectedApi.post("/resumes", async (c) => {
    const input = await body(
      c,
      z.object({
        title,
        content: resumeSchema,
        clientId: z.string().uuid().optional(),
      }),
    );
    return c.json(
      await service.createResume(
        c.env,
        c.get("userId"),
        input.title,
        input.content,
        input.clientId,
      ),
      201,
    );
  });
  protectedApi.get("/resumes/:id", async (c) =>
    c.json(await service.getResume(c.env, c.get("userId"), c.req.param("id"))),
  );
  protectedApi.patch("/resumes/:id", async (c) => {
    const input = await body(
      c,
      z.object({
        title,
        content: resumeSchema,
        revision,
        summary: z.string().max(200).default("Edited resume"),
      }),
    );
    return c.json(
      await service.updateResume(
        c.env,
        c.get("userId"),
        c.req.param("id"),
        input.revision,
        input.title,
        input.content,
        input.summary,
      ),
    );
  });
  protectedApi.delete("/resumes/:id", async (c) => {
    await service.deleteResume(c.env, c.get("userId"), c.req.param("id"));
    return c.json({ ok: true });
  });
  protectedApi.get("/resumes/:id/versions", async (c) =>
    c.json(
      await service.listVersions(c.env, c.get("userId"), c.req.param("id")),
    ),
  );
  protectedApi.post("/resumes/:id/versions", async (c) => {
    const input = await body(
      c,
      z.object({
        title,
        content: resumeSchema,
        revision,
        summary: z.string().max(200).default("Saved checkpoint"),
      }),
    );
    return c.json(
      await service.updateResume(
        c.env,
        c.get("userId"),
        c.req.param("id"),
        input.revision,
        input.title,
        input.content,
        input.summary,
      ),
      201,
    );
  });
  protectedApi.post("/resumes/:id/restore/:versionId", async (c) => {
    const input = await body(c, z.object({ revision }));
    return c.json(
      await service.restoreVersion(
        c.env,
        c.get("userId"),
        c.req.param("id"),
        c.req.param("versionId"),
        input.revision,
      ),
    );
  });
  protectedApi.get("/jobs", async (c) =>
    c.json(await service.listJobs(c.env, c.get("userId"), offset(c))),
  );
  protectedApi.get("/jobs/:id", async (c) =>
    c.json(await service.getJob(c.env, c.get("userId"), c.req.param("id"))),
  );
  protectedApi.post("/jobs", async (c) => {
    const input = await body(
      c,
      jobInputSchema.extend({ clientId: z.string().uuid().optional() }),
    );
    const { clientId, ...job } = input;
    return c.json(
      await service.createJob(c.env, c.get("userId"), job, clientId),
      201,
    );
  });
  protectedApi.patch("/jobs/:id", async (c) => {
    const input = await body(c, jobInputSchema.extend({ revision }));
    const { revision: expected, ...job } = input;
    return c.json(
      await service.updateJob(
        c.env,
        c.get("userId"),
        c.req.param("id"),
        job,
        expected,
      ),
    );
  });
  protectedApi.delete("/jobs/:id", async (c) => {
    await service.deleteJob(c.env, c.get("userId"), c.req.param("id"));
    return c.json({ ok: true });
  });
  protectedApi.get("/analyses", async (c) =>
    c.json(await service.listAnalyses(c.env, c.get("userId"), offset(c))),
  );
  protectedApi.post("/analyses", async (c) => {
    const input = await body(
      c,
      z.object({
        resumeId: z.string().uuid(),
        jobId: z.string().uuid(),
        expectedResumeRevision: z.number().int().positive().optional(),
        expectedJobRevision: z.number().int().positive().optional(),
        stage: z.enum(["student", "job-seeker", "professional"]).optional(),
      }),
    );
    return c.json(
      await service.createAnalysis(
        c.env,
        c.get("userId"),
        input.resumeId,
        input.jobId,
        {
          resumeRevision: input.expectedResumeRevision,
          jobRevision: input.expectedJobRevision,
          stage: input.stage,
        },
      ),
      201,
    );
  });
  protectedApi.get("/analyses/:id", async (c) =>
    c.json(
      await service.getAnalysis(c.env, c.get("userId"), c.req.param("id")),
    ),
  );
  protectedApi.delete("/analyses/:id", async (c) => {
    await service.deleteAnalysis(c.env, c.get("userId"), c.req.param("id"));
    return c.json({ ok: true });
  });
  protectedApi.post("/metrics", async (c) => {
    const input = await body(
      c,
      z.object({ event: productEventSchema }).strict(),
    );
    await rateLimit(c.env, "metrics:" + c.get("userId"), 120, 3600000);
    await recordProductEvent(c.env, input.event);
    return c.json({ ok: true }, 201);
  });
  protectedApi.get("/usage", async (c) =>
    c.json(await service.usageSummary(c.env, c.get("userId"))),
  );
  protectedApi.get("/export/account", async (c) =>
    c.json(await service.exportAccount(c.env, c.get("userId"))),
  );
  protectedApi.post("/feedback", async (c) => {
    const input = await body(
      c,
      z.object({
        category: z.enum(["bug", "suggestion", "other"]),
        message: z.string().trim().min(10).max(2000),
        rating: z.number().int().min(1).max(5).optional(),
      }),
    );
    await drizzle(c.env.DB)
      .insert(schema.feedback)
      .values({
        id: crypto.randomUUID(),
        userId: c.get("userId"),
        ...input,
        createdAt: Date.now(),
      });
    return c.json({ ok: true }, 201);
  });
  app.route("/api/v1", protectedApi);
  app.all("/api/*", (c) =>
    errorResponse(c, new ApiError(404, "NOT_FOUND", "Route not found.")),
  );
  return app;
}
