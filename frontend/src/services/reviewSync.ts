import { z } from "zod";
import type { CareerStage } from "../../../shared/scoring";
import { db, defaultSettings } from "../storage/workspace";
import { api, CloudError, currentUser, fetchCloudResume } from "./cloudApi";
import { getSyncOwner } from "./syncManager";

export type ReviewSyncTask = {
  id: string;
  owner: string;
  resumeId: string;
  jobId: string;
  cloudResumeId: string;
  cloudJobId: string;
  resumeHash: string;
  descriptionHash: string;
  stage: CareerStage;
  attempts: number;
  nextAttempt: number;
  blocked?: string;
};
const cloudJobSchema = z.object({
  id: z.string(),
  revision: z.number().int().positive(),
  description: z.string(),
});
async function hash(value: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function setReviewSync(owner: string, enabled: boolean) {
  await db.transaction("rw", db.settings, db.reviewQueue, async () => {
    const settings = await db.settings.get("profile");
    const owners = new Set(settings?.reviewSyncOwners ?? []);
    if (enabled) owners.add(owner);
    else owners.delete(owner);
    await db.settings.put({
      ...(settings ?? defaultSettings),
      reviewSyncOwners: [...owners],
    });
    if (!enabled) await db.reviewQueue.where("owner").equals(owner).delete();
  });
}

export async function queueReview(
  id: string,
  resumeId: string,
  jobId: string,
  source: { resume: string; description: string; stage: CareerStage },
) {
  const owner = getSyncOwner();
  if (!owner) return;
  const settings = await db.settings.get("profile");
  if (!settings?.reviewSyncOwners?.includes(owner)) return;
  const [resume, job, resumeHash, descriptionHash] = await Promise.all([
    db.syncLinks.get(owner + ":" + resumeId),
    db.jobLinks.get(owner + ":" + jobId),
    hash(source.resume),
    hash(source.description),
  ]);
  if (!resume || !job || resume.revision <= 0 || job.revision <= 0) return;
  await db.reviewQueue.put({
    id: owner + ":" + id,
    owner,
    resumeId,
    jobId,
    cloudResumeId: resume.cloudId,
    cloudJobId: job.cloudId,
    resumeHash,
    descriptionHash,
    stage: source.stage,
    attempts: 0,
    nextAttempt: 0,
  });
  void drainReviewSync().catch(() => undefined);
}

let draining = false;
export async function drainReviewSync() {
  if (draining || !navigator.onLine || !(await db.reviewQueue.count())) return;
  draining = true;
  try {
    const user = await currentUser();
    if (!user) return;
    const settings = await db.settings.get("profile");
    if (!settings?.reviewSyncOwners?.includes(user.id)) return;
    const tasks = await db.reviewQueue.where("owner").equals(user.id).toArray();
    for (const task of tasks) {
      if (task.blocked || task.nextAttempt > Date.now()) continue;
      try {
        const [localResume, localJob, resumeLink, jobLink] = await Promise.all([
          db.resumes.get(task.resumeId),
          db.jobs.get(task.jobId),
          db.syncLinks.get(user.id + ":" + task.resumeId),
          db.jobLinks.get(user.id + ":" + task.jobId),
        ]);
        if (
          !localResume ||
          !localJob ||
          !resumeLink ||
          !jobLink ||
          resumeLink.cloudId !== task.cloudResumeId ||
          jobLink.cloudId !== task.cloudJobId ||
          resumeLink.revision <= 0 ||
          jobLink.revision <= 0 ||
          (await hash(JSON.stringify(localResume.content))) !==
            task.resumeHash ||
          (await hash(localJob.description)) !== task.descriptionHash
        ) {
          await db.reviewQueue.update(task.id, {
            blocked: "Source changed or was unlinked. Run a new review.",
          });
          continue;
        }
        const [remoteResume, remoteJob] = await Promise.all([
          fetchCloudResume(task.cloudResumeId, user.id),
          api(
            "/jobs/" + encodeURIComponent(task.cloudJobId),
            "GET",
            undefined,
            user.id,
          ).then((value) => cloudJobSchema.parse(value)),
        ]);
        if (
          (await hash(JSON.stringify(remoteResume.content))) !==
            task.resumeHash ||
          (await hash(remoteJob.description)) !== task.descriptionHash
        ) {
          // Source edits must finish syncing before the matching review is created.
          throw new Error("Source sync pending");
        }
        const current = await db.reviewQueue.get(task.id);
        const consent = await db.settings.get("profile");
        if (!current || !consent?.reviewSyncOwners?.includes(user.id)) continue;
        await api(
          "/analyses",
          "POST",
          {
            resumeId: task.cloudResumeId,
            jobId: task.cloudJobId,
            expectedResumeRevision: remoteResume.revision,
            expectedJobRevision: remoteJob.revision,
            stage: task.stage,
          },
          user.id,
        );
        await db.reviewQueue.delete(task.id);
      } catch (error) {
        if (
          error instanceof CloudError &&
          ["ANALYSIS_LIMIT", "NOT_FOUND"].includes(error.code || "")
        ) {
          await db.reviewQueue.update(task.id, { blocked: error.message });
        } else {
          await db.reviewQueue.update(task.id, {
            attempts: task.attempts + 1,
            nextAttempt:
              Date.now() +
              Math.min(300000, 1000 * 2 ** Math.min(task.attempts, 8)),
          });
        }
      }
    }
  } finally {
    draining = false;
  }
}
