import { db, saveResume, type LocalResume } from "../storage/workspace";
import {
  CloudError,
  currentUser,
  fetchCloudResume,
  putCloudResume,
} from "./cloudApi";

export type SyncLink = {
  id: string;
  owner: string;
  localId: string;
  cloudId: string;
  revision: number;
};
export type SyncTask = {
  id: string;
  owner: string;
  localId: string;
  title: string;
  content: LocalResume["content"];
  stamp: number;
  attempts: number;
  nextAttempt: number;
  conflict: boolean;
};
let activeOwner: string | null = null;
let processing = false;
export function getSyncOwner() {
  return activeOwner;
}
export function setSyncOwner(owner: string | null) {
  activeOwner = owner;
}
export async function queueResume(
  resume: LocalResume,
  owner: string,
  duplicate = false,
) {
  const id = owner + ":" + resume.id;
  let link = await db.syncLinks.get(id);
  if (!link || duplicate) {
    link = {
      id,
      owner,
      localId: resume.id,
      cloudId: crypto.randomUUID(),
      revision: 0,
    };
    await db.syncLinks.put(link);
  }
  await db.syncQueue.put({
    id,
    owner,
    localId: resume.id,
    title: resume.title,
    content: resume.content,
    stamp: Date.now(),
    attempts: 0,
    nextAttempt: 0,
    conflict: false,
  });
}
export async function queueEditedResume(resume: LocalResume) {
  if (!activeOwner) return;
  const link = await db.syncLinks.get(activeOwner + ":" + resume.id);
  if (link && !(await db.syncQueue.get(link.id))?.conflict)
    await queueResume(resume, activeOwner);
}
export async function drainSync() {
  if (processing || !navigator.onLine || !activeOwner) return;
  processing = true;
  try {
    const user = await currentUser();
    if (!user || user.id !== activeOwner) {
      setSyncOwner(null);
      return;
    }
    const tasks = await db.syncQueue.where("owner").equals(user.id).toArray();
    for (const task of tasks) {
      if (task.conflict || task.nextAttempt > Date.now()) continue;
      const link = await db.syncLinks.get(task.id);
      if (!link) continue;
      try {
        let result;
        try {
          result = await putCloudResume({
            ...link,
            title: task.title,
            content: task.content,
          });
        } catch (e) {
          if (
            e instanceof CloudError &&
            e.status === 409 &&
            link.revision > 0
          ) {
            const remote = await fetchCloudResume(link.cloudId, link.owner);
            if (
              remote.title === task.title &&
              JSON.stringify(remote.content) === JSON.stringify(task.content)
            )
              result = remote;
            else throw e;
          } else throw e;
        }
        await db.transaction("rw", db.syncLinks, db.syncQueue, async () => {
          await db.syncLinks.put({ ...link, revision: result.revision });
          const current = await db.syncQueue.get(task.id);
          if (current?.stamp === task.stamp) await db.syncQueue.delete(task.id);
        });
      } catch (e) {
        const conflict =
          e instanceof CloudError && [404, 409].includes(e.status);
        await db.syncQueue.update(task.id, {
          conflict,
          attempts: task.attempts + 1,
          nextAttempt:
            Date.now() +
            Math.min(300000, 1000 * 2 ** Math.min(task.attempts, 8)),
        });
      }
    }
  } finally {
    processing = false;
  }
}
export async function resolveConflict(
  localId: string,
  owner: string,
  choice: "local" | "cloud" | "duplicate",
) {
  const id = owner + ":" + localId,
    link = await db.syncLinks.get(id),
    local = await db.resumes.get(localId);
  if (!link || !local) return;
  if (choice === "duplicate") {
    await queueResume(local, owner, true);
  } else {
    const remote = await fetchCloudResume(link.cloudId, link.owner);
    await db.syncLinks.put({ ...link, revision: remote.revision });
    if (choice === "cloud") {
      await db.syncQueue.delete(id);
      await saveResume(
        { ...local, title: remote.title, content: remote.content },
        true,
        false,
      );
    } else await queueResume(local, owner);
  }
  await drainSync();
}
