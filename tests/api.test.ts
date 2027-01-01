import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFile, readdir } from "node:fs/promises";
import { createApp } from "../backend/src/app";
import type { Env } from "../backend/src/types";
import { emptyResume } from "../shared/resume";

const origin = "http://localhost:5173";
const app = createApp(async (request) => request.headers.get("x-test-user"));
let mf: Miniflare;
let env: Env;
async function request(
  path: string,
  user: string,
  method = "GET",
  data?: unknown,
) {
  return app.request(
    "/api/v1" + path,
    {
      method,
      headers: {
        "x-test-user": user,
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    },
    env,
  );
}
beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch() { return new Response('test') } }",
      d1Databases: { DB: "cvpilot-test" },
    }),
  );
  const db = await mf.getD1Database("DB");
  for (const file of (await readdir("database/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.exec(await readFile("database/migrations/" + file, "utf8"));
  }
  await db.exec(
    "INSERT INTO user (id,name,email,emailVerified,createdAt,updatedAt) VALUES ('a','A','a@example.test',1,1,1),('b','B','b@example.test',1,1,1)",
  );
  env = {
    DB: db as unknown as D1Database,
    APP_ENV: "test",
    APP_ORIGIN: origin,
  };
}, 60000);
afterAll(async () => {
  await mf?.dispose();
});
describe("cloud workspace isolation", () => {
  it("requires a session and rejects cross-origin writes", async () => {
    expect((await request("/resumes", "")).status).toBe(401);
    const response = await app.request(
      "/api/v1/resumes",
      {
        method: "POST",
        headers: {
          "x-test-user": "a",
          Origin: "https://other.example",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: "Test", content: emptyResume() }),
      },
      env,
    );
    expect(response.status).toBe(403);
  });
  it("isolates records, detects conflicts and restores versions", async () => {
    const created = await request("/resumes", "a", "POST", {
      title: "Test",
      content: emptyResume(),
    });
    expect(created.status).toBe(201);
    const record = (await created.json()) as {
      id: string;
      revision: number;
      currentVersionId: string;
    };
    expect((await request("/resumes/" + record.id, "b")).status).toBe(404);
    expect((await request("/resumes/" + record.id, "b", "DELETE")).status).toBe(
      404,
    );
    const updated = await request("/resumes/" + record.id, "a", "PATCH", {
      title: "Updated",
      content: emptyResume(),
      revision: 1,
    });
    expect(updated.status).toBe(200);
    expect(
      (
        await request("/resumes/" + record.id, "a", "PATCH", {
          title: "Stale",
          content: emptyResume(),
          revision: 1,
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(
          "/resumes/" + record.id + "/restore/" + record.currentVersionId,
          "a",
          "POST",
          { revision: 2 },
        )
      ).status,
    ).toBe(200);
  });
  it("makes retried resume creation idempotent", async () => {
    const clientId = crypto.randomUUID(),
      payload = { clientId, title: "Retry", content: emptyResume() };
    const first = await request("/resumes", "b", "POST", payload);
    expect(first.status).toBe(201);
    const again = await request("/resumes", "b", "POST", payload);
    expect(again.status).toBe(201);
    expect(((await again.json()) as { id: string }).id).toBe(clientId);
    expect(
      (
        await request("/resumes", "b", "POST", {
          ...payload,
          title: "Different",
        })
      ).status,
    ).toBe(409);
  });
  it("rejects requests bound to a different account", async () => {
    const response = await app.request(
      "/api/v1/me",
      { headers: { "x-test-user": "b", "X-CVPilot-Account": "a" } },
      env,
    );
    expect(response.status).toBe(409);
  });
  it("syncs jobs idempotently and rejects stale or cross-user edits", async () => {
    const clientId = crypto.randomUUID();
    const job = {
      clientId,
      title: "Developer",
      company: "Example",
      location: "Remote",
      description: "React required. Build web applications.",
    };
    expect((await request("/jobs", "b", "POST", job)).status).toBe(201);
    expect((await request("/jobs", "b", "POST", job)).status).toBe(201);
    expect((await request("/jobs/" + clientId, "a")).status).toBe(404);
    const update = { ...job, revision: 1, title: "Updated" };
    expect(
      (await request("/jobs/" + clientId, "b", "PATCH", update)).status,
    ).toBe(200);
    expect(
      (await request("/jobs/" + clientId, "b", "PATCH", update)).status,
    ).toBe(409);
    expect(
      (await request("/jobs/" + clientId, "a", "PATCH", update)).status,
    ).toBe(404);
  });
  it("validates bodies and computes analyses server-side", async () => {
    expect(
      (await request("/jobs", "a", "POST", { description: "short" })).status,
    ).toBe(400);
    const job = await request("/jobs", "a", "POST", {
      title: "Developer",
      company: "Example",
      location: "Remote",
      description: "React required. Build web applications.",
    });
    expect(job.status).toBe(201);
    const { id: jobId, revision: jobRevision } = (await job.json()) as {
      id: string;
      revision: number;
    };
    const list = (await (await request("/resumes", "a")).json()) as {
      id: string;
      revision: number;
    }[];
    expect(
      (await request("/analyses", "b", "POST", { jobId, resumeId: list[0].id }))
        .status,
    ).toBe(404);
    const analysis = await request("/analyses", "a", "POST", {
      jobId,
      resumeId: list[0].id,
    });
    expect(analysis.status).toBe(201);
    expect(
      (
        await request("/analyses", "a", "POST", {
          jobId,
          resumeId: list[0].id,
          expectedResumeRevision: 999,
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await request("/analyses", "a", "POST", {
          jobId,
          resumeId: list[0].id,
          expectedJobRevision: 999,
        })
      ).status,
    ).toBe(409);
    const staged = await request("/analyses", "a", "POST", {
      jobId,
      resumeId: list[0].id,
      expectedResumeRevision: list[0].revision,
      expectedJobRevision: jobRevision,
      stage: "student",
    });
    expect(staged.status).toBe(201);
    const concurrent = await Promise.all(
      Array.from({ length: 4 }, () =>
        request("/analyses", "a", "POST", {
          jobId,
          resumeId: list[0].id,
          stage: "student",
        }),
      ),
    );
    const ids = await Promise.all(
      concurrent.map(async (response) => {
        expect(response.status).toBe(201);
        return ((await response.json()) as { id: string }).id;
      }),
    );
    expect(new Set(ids).size).toBe(1);
    expect(
      ((await staged.json()) as { result: { stage: string } }).result.stage,
    ).toBe("student");
    expect(
      ((await analysis.json()) as { result: { version: string } }).result
        .version,
    ).toBe("ats-readiness-v1");
  });
  it("deletes owned data with the account only after confirmation", async () => {
    expect(
      (await request("/me", "a", "DELETE", { confirmation: "no" })).status,
    ).toBe(400);
    expect(
      (
        await request("/me", "a", "DELETE", {
          confirmation: "DELETE MY ACCOUNT",
        })
      ).status,
    ).toBe(200);
    const count = await env.DB.prepare(
      "SELECT count(*) AS n FROM resumes WHERE user_id='a'",
    ).first<{ n: number }>();
    expect(count?.n).toBe(0);
  });
});

describe("optional product metrics", () => {
  it("accepts only fixed event names and never stores submitted content or user IDs", async () => {
    expect((await request("/metrics", "")).status).toBe(401);
    expect(
      (
        await request("/metrics", "a", "POST", {
          event: "match_saved",
          text: "private",
        })
      ).status,
    ).toBe(400);
    expect(
      (await request("/metrics", "a", "POST", { event: "arbitrary" })).status,
    ).toBe(400);
    expect(
      (await request("/metrics", "a", "POST", { event: "match_saved" })).status,
    ).toBe(201);
    const row = await env.DB.prepare(
      "SELECT * FROM product_metrics WHERE event = ?",
    )
      .bind("match_saved")
      .first();
    expect(row).toEqual({
      day: expect.any(String),
      event: "match_saved",
      count: 1,
    });
  });
  it("prunes old aggregates", async () => {
    const { recordProductEvent, pruneProductMetrics } =
      await import("../backend/src/services/productMetrics");
    await recordProductEvent(
      env,
      "resume_imported",
      Date.now() - 40 * 86400000,
    );
    await pruneProductMetrics(env);
    const row = await env.DB.prepare(
      "SELECT * FROM product_metrics WHERE event = ?",
    )
      .bind("resume_imported")
      .first();
    expect(row).toBeNull();
  });
});

it("limits writes by hashed client IP when configured", async () => {
  const { hashedIp } = await import("../backend/src/security");
  const configured = {
    ...env,
    RATE_LIMIT_SECRET: "test-secret-at-least-thirty-two-characters",
  };
  const ip = "192.0.2.10";
  const key =
    "write-ip:" +
    (await hashedIp(configured, ip)) +
    ":" +
    Math.floor(Date.now() / 60000);
  await env.DB.prepare(
    "INSERT OR REPLACE INTO rate_limits (key,count,expires_at) VALUES (?,300,?)",
  )
    .bind(key, Date.now() + 60000)
    .run();
  const response = await app.request(
    "/api/v1/feedback",
    {
      method: "POST",
      headers: {
        "x-test-user": "a",
        Origin: origin,
        "CF-Connecting-IP": ip,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category: "other",
        message: "Synthetic feedback message",
      }),
    },
    configured,
  );
  expect(response.status).toBe(429);
  expect((await response.text()).includes(ip)).toBe(false);
});

it("maps database quota errors without exposing provider details", async () => {
  const unavailable = createApp(async () => {
    throw new Error("D1 quota exceeded: private detail");
  });
  const response = await unavailable.request("/api/v1/resumes", {}, env);
  expect(response.status).toBe(503);
  const body = (await response.json()) as {
    error: { code: string; message: string };
  };
  expect(body.error.code).toBe("QUOTA_EXCEEDED");
  expect(body.error.message).not.toContain("private detail");
});

it("counts successful cloud writes once, not retries or conflicts", async () => {
  await env.DB.prepare(
    "INSERT INTO user (id,name,email,emailVerified,createdAt,updatedAt) VALUES ('c','C','c@example.test',1,1,1)",
  ).run();
  const resumeId = crypto.randomUUID(),
    jobId = crypto.randomUUID();
  const resumeInput = {
    clientId: resumeId,
    title: "Test",
    content: emptyResume(),
  };
  const jobInput = {
    clientId: jobId,
    title: "Developer",
    company: "Example",
    location: "Remote",
    description: "React required. Build web applications.",
  };
  expect((await request("/resumes", "c", "POST", resumeInput)).status).toBe(
    201,
  );
  expect((await request("/resumes", "c", "POST", resumeInput)).status).toBe(
    201,
  );
  expect((await request("/jobs", "c", "POST", jobInput)).status).toBe(201);
  expect((await request("/jobs", "c", "POST", jobInput)).status).toBe(201);
  expect(
    (
      await request("/jobs/" + jobId, "c", "PATCH", {
        ...jobInput,
        revision: 1,
      })
    ).status,
  ).toBe(200);
  expect(
    (
      await request("/jobs/" + jobId, "c", "PATCH", {
        ...jobInput,
        revision: 1,
      })
    ).status,
  ).toBe(409);
  expect(
    (await request("/analyses", "c", "POST", { resumeId, jobId })).status,
  ).toBe(201);
  expect(
    (await request("/analyses", "c", "POST", { resumeId, jobId })).status,
  ).toBe(201);
  const usage = (await (await request("/usage", "c")).json()) as {
    today: { cloudSaves: number; analyses: number };
  };
  expect(usage.today).toEqual({ cloudSaves: 3, analyses: 1 });
});
