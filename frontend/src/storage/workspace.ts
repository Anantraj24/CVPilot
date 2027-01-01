import Dexie, { type Table } from "dexie";
import type { SyncLink, SyncTask } from "../services/syncManager";
import type { JobSyncTask } from "../services/jobSync";
import type { ReviewSyncTask } from "../services/reviewSync";
import { readResume, type Resume } from "../../../shared/resume";
import type { JobInput } from "../../../shared/jobs";
import type { Analysis } from "../../../shared/scoring";

export type LocalResume = {
  id: string;
  title: string;
  content: Resume;
  updatedAt: number;
};
export type Version = {
  id: string;
  resumeId: string;
  content: Resume;
  createdAt: number;
};
export type LocalJob = JobInput & {
  id: string;
  checksum: string;
  updatedAt: number;
};
export type SavedAnalysis = {
  id: string;
  resumeId: string;
  jobId: string;
  result: Analysis;
  createdAt: number;
};
export type JobLink = {
  id: string;
  owner: string;
  localId: string;
  cloudId: string;
  revision: number;
  snapshot: string;
};
export type Settings = {
  id: string;
  name: string;
  stage: "student" | "job-seeker" | "professional";
  theme: "light" | "dark" | "system";
  hideGettingStarted?: boolean;
  shareUsageMetrics?: boolean;
  reviewSyncOwners?: string[];
  goal?: "build" | "compare" | "organize";
};
class Workspace extends Dexie {
  resumes!: Table<LocalResume, string>;
  versions!: Table<Version, string>;
  jobs!: Table<LocalJob, string>;
  analyses!: Table<SavedAnalysis, string>;
  settings!: Table<Settings, string>;
  syncLinks!: Table<SyncLink, string>;
  syncQueue!: Table<SyncTask, string>;
  jobLinks!: Table<JobLink, string>;
  jobQueue!: Table<JobSyncTask, string>;
  reviewQueue!: Table<ReviewSyncTask, string>;
  constructor() {
    super("cvpilot-workspace");
    this.version(1).stores({
      resumes: "id,updatedAt",
      versions: "id,resumeId,createdAt",
      jobs: "id,checksum,updatedAt",
      analyses: "id,resumeId,jobId,createdAt",
      settings: "id",
    });
    this.version(2).stores({
      syncLinks: "id,owner,localId",
      syncQueue: "id,owner,localId",
    });
    this.version(3).stores({ jobLinks: "id,owner,localId" });
    this.version(4).stores({ jobQueue: "id,owner,localId" });
    this.version(5).stores({ reviewQueue: "id,owner,resumeId,jobId" });
  }
}
export const db = new Workspace();
export const defaultSettings: Settings = {
  id: "profile",
  name: "",
  stage: "student",
  theme: "system",
};
export async function saveResume(
  item: LocalResume,
  checkpoint = false,
  sync = true,
) {
  const content = readResume(item.content);
  await db.transaction("rw", db.resumes, db.versions, async () => {
    await db.resumes.put({ ...item, content, updatedAt: Date.now() });
    if (checkpoint) {
      await db.versions.add({
        id: crypto.randomUUID(),
        resumeId: item.id,
        content,
        createdAt: Date.now(),
      });
      const versions = await db.versions
        .where("resumeId")
        .equals(item.id)
        .sortBy("createdAt");
      if (versions.length > 20)
        await db.versions.bulkDelete(
          versions.slice(0, versions.length - 20).map((v) => v.id),
        );
    }
  });
  if (sync) {
    const { queueEditedResume, drainSync } =
      await import("../services/syncManager");
    await queueEditedResume(item);
    void drainSync().catch(() => undefined);
  }
}
export async function deleteResume(id: string) {
  await db.transaction(
    "rw",
    [
      db.resumes,
      db.versions,
      db.analyses,
      db.syncLinks,
      db.syncQueue,
      db.reviewQueue,
    ],
    async () => {
      await db.reviewQueue.where("resumeId").equals(id).delete();
      const links = await db.syncLinks.where("localId").equals(id).toArray();
      await db.syncQueue.bulkDelete(links.map((l) => l.id));
      await db.syncLinks.bulkDelete(links.map((l) => l.id));
      await db.resumes.delete(id);
      await db.versions.where("resumeId").equals(id).delete();
      await db.analyses.where("resumeId").equals(id).delete();
    },
  );
}
export async function exportLocalData() {
  return db.transaction(
    "r",
    db.resumes,
    db.versions,
    db.jobs,
    db.analyses,
    db.settings,
    async () => ({
      schemaVersion: 1,
      resumes: await db.resumes.toArray(),
      versions: await db.versions.toArray(),
      jobs: await db.jobs.toArray(),
      analyses: await db.analyses.toArray(),
      settings: await db.settings.toArray(),
    }),
  );
}
export function storageError(error: unknown): string {
  return error instanceof Error && error.name === "QuotaExceededError"
    ? "Browser storage is full. Export your data and remove an old workspace item."
    : "Could not save to browser storage. Check your browser storage settings and retry.";
}
export function downloadFile(data: Blob, filename: string) {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
