import { and, desc, eq, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as s from "../../../database/schema";
import { readResume, resumeText, type Resume } from "../../../shared/resume";
import { extractRequirements, type JobInput } from "../../../shared/jobs";
import { analyze, type CareerStage } from "../../../shared/scoring";
import { ApiError, notFound } from "../errors";
import type { Env } from "../types";

const database = (env: Env) => drizzle(env.DB, { schema: s });
const id = () => crypto.randomUUID();
// Count only a newly committed record. The statement runs in the same D1
// transaction as the write, so retries and failed writes do not inflate usage.
function countUsage(
  env: Env,
  userId: string,
  kind: "cloud_saves_count" | "analyses_count",
  table: "resumes" | "jobs" | "analyses",
  recordId: string,
  now: number,
  versionId?: string,
  previousChanged = false,
) {
  const day = new Date(now).toISOString().slice(0, 10);
  const saves = kind === "cloud_saves_count" ? 1 : 0;
  const analyses = kind === "analyses_count" ? 1 : 0;
  return env.DB.prepare(
    "INSERT INTO daily_usage (user_id,usage_date,analyses_count,cloud_saves_count,exports_count,updated_at) " +
      "SELECT ?,?,?,?,0,? WHERE EXISTS (SELECT 1 FROM " +
      table +
      " WHERE id=? AND user_id=?" +
      (versionId ? " AND current_version_id=?" : "") +
      (previousChanged ? " AND changes()=1" : "") +
      ") " +
      "ON CONFLICT(user_id,usage_date) DO UPDATE SET analyses_count=analyses_count+excluded.analyses_count, " +
      "cloud_saves_count=cloud_saves_count+excluded.cloud_saves_count,updated_at=excluded.updated_at",
  ).bind(
    userId,
    day,
    analyses,
    saves,
    now,
    recordId,
    userId,
    ...(versionId ? [versionId] : []),
  );
}

async function checksum(text: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function listResumes(env: Env, userId: string, offset: number) {
  return database(env)
    .select()
    .from(s.resumes)
    .where(eq(s.resumes.userId, userId))
    .orderBy(desc(s.resumes.updatedAt))
    .limit(50)
    .offset(offset);
}
export async function getResume(env: Env, userId: string, resumeId: string) {
  const db = database(env);
  const [record] = await db
    .select()
    .from(s.resumes)
    .where(and(eq(s.resumes.id, resumeId), eq(s.resumes.userId, userId)))
    .limit(1);
  if (!record) return notFound();
  const [version] = await db
    .select()
    .from(s.versions)
    .where(
      and(
        eq(s.versions.id, record.currentVersionId || ""),
        eq(s.versions.resumeId, record.id),
      ),
    )
    .limit(1);
  if (!version)
    throw new ApiError(
      409,
      "VERSION_MISSING",
      "The current version is unavailable.",
    );
  return { ...record, content: readResume(JSON.parse(version.contentJson)) };
}
export async function createResume(
  env: Env,
  userId: string,
  title: string,
  content: Resume,
  clientId?: string,
) {
  const resumeId = clientId || id(),
    versionId = id(),
    now = Date.now(),
    json = JSON.stringify(content),
    hash = await checksum(json);
  const results = await env.DB.batch([
    env.DB.prepare(
      "INSERT OR IGNORE INTO resumes (id,user_id,title,target_role,current_version_id,revision,created_at,updated_at) SELECT ?,?,?, '',?,1,?,? WHERE (SELECT count(*) FROM resumes WHERE user_id=?) < 10",
    ).bind(resumeId, userId, title, versionId, now, now, userId),
    env.DB.prepare(
      "INSERT INTO resume_versions (id,resume_id,version_number,source,content_json,plain_text,change_summary,checksum,created_at) SELECT ?,id,1,'cloud',?,?, 'Initial version',?,? FROM resumes WHERE id=? AND user_id=? AND current_version_id=?",
    ).bind(
      versionId,
      json,
      resumeText(content),
      hash,
      now,
      resumeId,
      userId,
      versionId,
    ),
    countUsage(
      env,
      userId,
      "cloud_saves_count",
      "resumes",
      resumeId,
      now,
      versionId,
    ),
  ]);
  if (!results[0].meta.changes && clientId) {
    const [existing] = await database(env)
      .select()
      .from(s.resumes)
      .where(and(eq(s.resumes.id, clientId), eq(s.resumes.userId, userId)))
      .limit(1);
    if (existing) {
      const record = await getResume(env, userId, clientId);
      if (record.title === title && JSON.stringify(record.content) === json)
        return record;
      throw new ApiError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This upload differs from the saved resume.",
      );
    }
  }
  if (!results[0].meta.changes)
    throw new ApiError(
      409,
      "RESUME_LIMIT",
      "The cloud limit is 10 resumes. Remove one before saving.",
    );
  return getResume(env, userId, resumeId);
}
export async function updateResume(
  env: Env,
  userId: string,
  resumeId: string,
  revision: number,
  title: string,
  content: Resume,
  summary: string,
) {
  const versionId = id(),
    now = Date.now(),
    json = JSON.stringify(content),
    hash = await checksum(json);
  const results = await env.DB.batch([
    env.DB.prepare(
      "UPDATE resumes SET title=?,revision=revision+1,current_version_id=?,updated_at=? WHERE id=? AND user_id=? AND revision=?",
    ).bind(title, versionId, now, resumeId, userId, revision),
    env.DB.prepare(
      "INSERT INTO resume_versions (id,resume_id,version_number,source,content_json,plain_text,change_summary,checksum,created_at) SELECT ?,id,revision,'cloud',?,?,?,?,? FROM resumes WHERE id=? AND user_id=? AND current_version_id=?",
    ).bind(
      versionId,
      json,
      resumeText(content),
      summary,
      hash,
      now,
      resumeId,
      userId,
      versionId,
    ),
    env.DB.prepare(
      "DELETE FROM resume_versions WHERE resume_id IN (SELECT id FROM resumes WHERE id=? AND user_id=? AND current_version_id=?) AND version_number <= (SELECT revision-20 FROM resumes WHERE id=? AND user_id=?)",
    ).bind(resumeId, userId, versionId, resumeId, userId),
    countUsage(
      env,
      userId,
      "cloud_saves_count",
      "resumes",
      resumeId,
      now,
      versionId,
    ),
  ]);
  if (!results[0].meta.changes) {
    await getResume(env, userId, resumeId);
    throw new ApiError(
      409,
      "REVISION_CONFLICT",
      "A newer cloud version exists. Choose which version to keep.",
    );
  }
  return getResume(env, userId, resumeId);
}
export async function listVersions(env: Env, userId: string, resumeId: string) {
  await getResume(env, userId, resumeId);
  return database(env)
    .select()
    .from(s.versions)
    .where(eq(s.versions.resumeId, resumeId))
    .orderBy(desc(s.versions.versionNumber))
    .limit(20);
}
export async function restoreVersion(
  env: Env,
  userId: string,
  resumeId: string,
  versionId: string,
  revision: number,
) {
  const record = await getResume(env, userId, resumeId);
  const [version] = await database(env)
    .select()
    .from(s.versions)
    .where(and(eq(s.versions.id, versionId), eq(s.versions.resumeId, resumeId)))
    .limit(1);
  if (!version) return notFound();
  return updateResume(
    env,
    userId,
    resumeId,
    revision,
    record.title,
    readResume(JSON.parse(version.contentJson)),
    "Restored version " + version.versionNumber,
  );
}
export async function deleteResume(env: Env, userId: string, resumeId: string) {
  const rows = await database(env)
    .delete(s.resumes)
    .where(and(eq(s.resumes.id, resumeId), eq(s.resumes.userId, userId)))
    .returning({ id: s.resumes.id });
  if (!rows.length) return notFound();
}
export async function listJobs(env: Env, userId: string, offset: number) {
  return database(env)
    .select()
    .from(s.jobs)
    .where(eq(s.jobs.userId, userId))
    .orderBy(desc(s.jobs.updatedAt))
    .limit(50)
    .offset(offset);
}
export async function getJob(env: Env, userId: string, jobId: string) {
  const [job] = await database(env)
    .select()
    .from(s.jobs)
    .where(and(eq(s.jobs.id, jobId), eq(s.jobs.userId, userId)))
    .limit(1);
  return job || notFound();
}
export async function createJob(
  env: Env,
  userId: string,
  job: JobInput,
  clientId?: string,
) {
  const jobId = clientId || id(),
    now = Date.now();
  const [result] = await env.DB.batch([
    env.DB.prepare(
      "INSERT OR IGNORE INTO jobs (id,user_id,company_name,job_title,location,description_raw,description_json,status,created_at,updated_at) SELECT ?,?,?,?,?,?,?,'saved',?,? WHERE (SELECT count(*) FROM jobs WHERE user_id=?) < 30",
    ).bind(
      jobId,
      userId,
      job.company,
      job.title,
      job.location,
      job.description,
      JSON.stringify(extractRequirements(job.description)),
      now,
      now,
      userId,
    ),
    countUsage(
      env,
      userId,
      "cloud_saves_count",
      "jobs",
      jobId,
      now,
      undefined,
      true,
    ),
  ]);
  if (!result.meta.changes && clientId) {
    const [existing] = await database(env)
      .select()
      .from(s.jobs)
      .where(and(eq(s.jobs.id, clientId), eq(s.jobs.userId, userId)))
      .limit(1);
    if (existing) {
      if (
        existing.company === job.company &&
        existing.title === job.title &&
        existing.location === job.location &&
        existing.description === job.description
      )
        return existing;
      throw new ApiError(
        409,
        "JOB_CONFLICT",
        "This job differs from the saved cloud version.",
      );
    }
  }
  if (!result.meta.changes)
    throw new ApiError(409, "JOB_LIMIT", "The cloud limit is 30 jobs.");
  return getJob(env, userId, jobId);
}
export async function updateJob(
  env: Env,
  userId: string,
  jobId: string,
  job: JobInput,
  revision: number,
) {
  const now = Date.now();
  const [updated] = await env.DB.batch([
    env.DB.prepare(
      "UPDATE jobs SET company_name=?,job_title=?,location=?,description_raw=?,description_json=?,revision=revision+1,updated_at=? WHERE id=? AND user_id=? AND revision=?",
    ).bind(
      job.company,
      job.title,
      job.location,
      job.description,
      JSON.stringify(extractRequirements(job.description)),
      now,
      jobId,
      userId,
      revision,
    ),
    countUsage(
      env,
      userId,
      "cloud_saves_count",
      "jobs",
      jobId,
      now,
      undefined,
      true,
    ),
  ]);
  if (updated.meta.changes) return getJob(env, userId, jobId);
  await getJob(env, userId, jobId);
  throw new ApiError(
    409,
    "REVISION_CONFLICT",
    "A newer cloud job exists. Choose which version to keep.",
  );
}
export async function deleteJob(env: Env, userId: string, jobId: string) {
  const rows = await database(env)
    .delete(s.jobs)
    .where(and(eq(s.jobs.id, jobId), eq(s.jobs.userId, userId)))
    .returning({ id: s.jobs.id });
  if (!rows.length) return notFound();
}
export async function createAnalysis(
  env: Env,
  userId: string,
  resumeId: string,
  jobId: string,
  expected?: {
    resumeRevision?: number;
    jobRevision?: number;
    stage?: CareerStage;
  },
) {
  const record = await getResume(env, userId, resumeId),
    job = await getJob(env, userId, jobId);
  if (
    (expected?.resumeRevision !== undefined &&
      expected.resumeRevision !== record.revision) ||
    (expected?.jobRevision !== undefined &&
      expected.jobRevision !== job.revision)
  )
    throw new ApiError(
      409,
      "REVISION_CONFLICT",
      "The source versions changed. Sync the sources and retry.",
    );
  const [profile] = await database(env)
    .select({ stage: s.profiles.careerStage })
    .from(s.profiles)
    .where(eq(s.profiles.userId, userId))
    .limit(1);
  const stage =
    expected?.stage ??
    (profile?.stage === "student" || profile?.stage === "professional"
      ? profile.stage
      : "job-seeker");
  const findExisting = () =>
    database(env)
      .select()
      .from(s.analyses)
      .where(
        and(
          eq(s.analyses.userId, userId),
          eq(s.analyses.resumeVersionId, record.currentVersionId!),
          eq(s.analyses.jobId, jobId),
          eq(s.analyses.jobRevision, job.revision),
          eq(s.analyses.careerStage, stage),
        ),
      )
      .limit(1);
  const [existing] = await findExisting();
  if (existing)
    return {
      id: existing.id,
      result: JSON.parse(existing.resultJson) as ReturnType<typeof analyze>,
      createdAt: existing.createdAt,
    };
  const result = analyze(record.content, job.description, stage),
    analysisId = id(),
    now = Date.now();
  const [inserted] = await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO analyses (id,user_id,resume_version_id,job_id,job_revision,career_stage,score,scoring_version,result_json,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM analyses WHERE user_id=?) < 50 AND NOT EXISTS (SELECT 1 FROM analyses WHERE user_id=? AND resume_version_id=? AND job_id=? AND job_revision=? AND career_stage=?)",
    ).bind(
      analysisId,
      userId,
      record.currentVersionId!,
      jobId,
      job.revision,
      stage,
      result.score,
      result.version,
      JSON.stringify(result),
      now,
      userId,
      userId,
      record.currentVersionId!,
      jobId,
      job.revision,
      stage,
    ),
    countUsage(env, userId, "analyses_count", "analyses", analysisId, now),
  ]);
  if (!inserted.meta.changes) {
    const [concurrent] = await findExisting();
    if (concurrent)
      return {
        id: concurrent.id,
        result: JSON.parse(concurrent.resultJson) as ReturnType<typeof analyze>,
        createdAt: concurrent.createdAt,
      };
    throw new ApiError(
      409,
      "ANALYSIS_LIMIT",
      "The cloud limit is 50 analyses.",
    );
  }
  return { id: analysisId, result, createdAt: now };
}
export async function listAnalyses(env: Env, userId: string, offset: number) {
  return database(env)
    .select()
    .from(s.analyses)
    .where(eq(s.analyses.userId, userId))
    .orderBy(desc(s.analyses.createdAt))
    .limit(50)
    .offset(offset);
}
export async function getAnalysis(
  env: Env,
  userId: string,
  analysisId: string,
) {
  const [row] = await database(env)
    .select()
    .from(s.analyses)
    .where(and(eq(s.analyses.id, analysisId), eq(s.analyses.userId, userId)))
    .limit(1);
  return row || notFound();
}
export async function deleteAnalysis(
  env: Env,
  userId: string,
  analysisId: string,
) {
  const rows = await database(env)
    .delete(s.analyses)
    .where(and(eq(s.analyses.id, analysisId), eq(s.analyses.userId, userId)))
    .returning({ id: s.analyses.id });
  if (!rows.length) return notFound();
}
export async function exportAccount(env: Env, userId: string) {
  const db = database(env);
  const records = await db
    .select()
    .from(s.resumes)
    .where(eq(s.resumes.userId, userId));
  const allVersions = await db
    .select({ version: s.versions })
    .from(s.versions)
    .innerJoin(s.resumes, eq(s.versions.resumeId, s.resumes.id))
    .where(eq(s.resumes.userId, userId));
  return {
    resumes: records,
    versions: allVersions.map((v) => v.version),
    jobs: await listJobs(env, userId, 0),
    analyses: await listAnalyses(env, userId, 0),
    profile: await db
      .select()
      .from(s.profiles)
      .where(eq(s.profiles.userId, userId)),
    feedback: await db
      .select()
      .from(s.feedback)
      .where(eq(s.feedback.userId, userId)),
    usage: await db.select().from(s.usage).where(eq(s.usage.userId, userId)),
    audit: await db
      .select()
      .from(s.auditEvents)
      .where(eq(s.auditEvents.userId, userId)),
  };
}
export async function deleteAccount(env: Env, userId: string) {
  await database(env).delete(s.user).where(eq(s.user.id, userId));
}
export async function usageSummary(env: Env, userId: string) {
  const db = database(env);
  const [resumes, jobs, analyses] = await Promise.all([
    db
      .select({ id: s.resumes.id })
      .from(s.resumes)
      .where(eq(s.resumes.userId, userId)),
    db.select({ id: s.jobs.id }).from(s.jobs).where(eq(s.jobs.userId, userId)),
    db
      .select({ id: s.analyses.id })
      .from(s.analyses)
      .where(eq(s.analyses.userId, userId)),
  ]);
  const day = new Date().toISOString().slice(0, 10);
  const [daily] = await db
    .select()
    .from(s.usage)
    .where(and(eq(s.usage.userId, userId), eq(s.usage.date, day)))
    .limit(1);
  return {
    resumes: resumes.length,
    jobs: jobs.length,
    analyses: analyses.length,
    today: {
      analyses: daily?.analysesCount ?? 0,
      cloudSaves: daily?.cloudSavesCount ?? 0,
    },
    limits: { resumes: 10, jobs: 30, analyses: 50, versions: 20 },
  };
}
export async function pruneRateLimits(env: Env) {
  await database(env)
    .delete(s.rateLimits)
    .where(lt(s.rateLimits.expiresAt, Date.now()));
}
