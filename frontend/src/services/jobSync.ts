import { z } from "zod";
import type { JobInput } from "../../../shared/jobs";
import { db, type JobLink, type LocalJob } from "../storage/workspace";
import { api, CloudError, currentUser } from "./cloudApi";
import { getSyncOwner } from "./syncManager";

export type JobSyncTask = {
  id: string;
  owner: string;
  localId: string;
  stamp: string;
  attempts: number;
  nextAttempt: number;
};
export const jobFields = (job: JobInput): JobInput => ({
  company: job.company,
  title: job.title,
  location: job.location,
  description: job.description,
});
export const jobSnapshot = (job: JobInput) => JSON.stringify(jobFields(job));
const cloudJob = z.object({
  id: z.string(),
  revision: z.number().int().positive(),
  company: z.string(),
  title: z.string(),
  location: z.string(),
  description: z.string(),
});
let draining = false;

// Only jobs previously explicitly linked to an account are eligible for updates.
export async function saveEditedJob(job: LocalJob) {
  await db.transaction("rw", db.jobs, db.jobLinks, db.jobQueue, async () => {
    await db.jobs.put(job);
    const links = await db.jobLinks.where("localId").equals(job.id).toArray();
    for (const link of links) {
      if (link.revision <= 0 || link.owner !== getSyncOwner()) continue;
      await db.jobQueue.put({
        id: link.id,
        owner: link.owner,
        localId: job.id,
        stamp: crypto.randomUUID(),
        attempts: 0,
        nextAttempt: 0,
      });
    }
  });
  void drainJobSync().catch(() => undefined);
}

export async function drainJobSync() {
  if (draining || !navigator.onLine || !(await db.jobQueue.count())) return;
  draining = true;
  try {
    const user = await currentUser();
    if (!user) return;
    const tasks = await db.jobQueue.where("owner").equals(user.id).toArray();
    for (const task of tasks) {
      if (task.nextAttempt > Date.now()) continue;
      const [link, job] = await Promise.all([
        db.jobLinks.get(task.id),
        db.jobs.get(task.localId),
      ]);
      if (!link || !job || link.revision <= 0) {
        await db.jobQueue.delete(task.id);
        continue;
      }
      try {
        let result: JobInput & { revision: number };
        if (link.snapshot === jobSnapshot(job)) {
          result = { revision: link.revision, ...jobFields(job) };
        } else {
          try {
            result = cloudJob.parse(
              await api(
                "/jobs/" + encodeURIComponent(link.cloudId),
                "PATCH",
                {
                  ...jobFields(job),
                  revision: link.revision,
                },
                user.id,
              ),
            );
          } catch (error) {
            if (
              !(error instanceof CloudError) ||
              error.code !== "REVISION_CONFLICT"
            )
              throw error;
            const remote = cloudJob.parse(
              await api(
                "/jobs/" + encodeURIComponent(link.cloudId),
                "GET",
                undefined,
                user.id,
              ),
            );
            if (jobSnapshot(remote) !== jobSnapshot(job)) {
              await markConflict(link, task);
              continue;
            }
            result = remote;
          }
        }
        await db.transaction("rw", db.jobLinks, db.jobQueue, async () => {
          const current = await db.jobQueue.get(task.id);
          const currentLink = await db.jobLinks.get(task.id);
          if (!current || !currentLink || currentLink.cloudId !== link.cloudId)
            return;
          await db.jobLinks.put({
            ...currentLink,
            revision: result.revision,
            snapshot: jobSnapshot(result),
          });
          if (current.stamp === task.stamp) await db.jobQueue.delete(task.id);
        });
      } catch {
        await db.jobQueue.update(task.id, {
          attempts: task.attempts + 1,
          nextAttempt:
            Date.now() +
            Math.min(300000, 1000 * 2 ** Math.min(task.attempts, 8)),
        });
      }
    }
  } finally {
    draining = false;
  }
}

async function markConflict(link: JobLink, task: JobSyncTask) {
  await db.transaction("rw", db.jobLinks, db.jobQueue, async () => {
    const current = await db.jobQueue.get(task.id);
    const currentLink = await db.jobLinks.get(task.id);
    if (!current || !currentLink || currentLink.cloudId !== link.cloudId)
      return;
    await db.jobLinks.put({ ...currentLink, revision: -1 });
    await db.jobQueue.delete(task.id);
  });
}
