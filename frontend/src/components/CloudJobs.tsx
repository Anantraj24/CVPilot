import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { jobChecksum, type JobInput } from "../../../shared/jobs";
import { api, CloudError, currentUser } from "../services/cloudApi";
import { db, type LocalJob } from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";

const cloudJobSchema = z.object({
  id: z.string(),
  revision: z.number().int().positive(),
  company: z.string(),
  title: z.string(),
  location: z.string(),
  description: z.string(),
});
type CloudJob = z.infer<typeof cloudJobSchema>;
const fields = (job: JobInput): JobInput => ({
  company: job.company,
  title: job.title,
  location: job.location,
  description: job.description,
});
const snapshot = (job: JobInput) => JSON.stringify(fields(job));
async function fetchJob(id: string, owner: string) {
  return cloudJobSchema.parse(
    await api("/jobs/" + encodeURIComponent(id), "GET", undefined, owner),
  );
}
export function CloudJobs({ owner }: { owner: string }) {
  const { jobs, refresh } = useWorkspace();
  const [remote, setRemote] = useState<CloudJob[]>([]),
    [conflicts, setConflicts] = useState<string[]>([]);
  const [linked, setLinked] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setRemote(
      z
        .array(cloudJobSchema)
        .parse(await api("/jobs", "GET", undefined, owner)),
    );
    const links = await db.jobLinks.where("owner").equals(owner).toArray();
    setConflicts(links.filter((l) => l.revision < 0).map((l) => l.localId));
    setLinked(links.filter((l) => l.revision !== 0).map((l) => l.localId));
    const queued = await db.jobQueue.where("owner").equals(owner).toArray();
    setPending(queued.map((task) => task.localId));
  }, [owner]);
  useEffect(() => {
    void load().catch(() => setMessage("Cloud jobs could not be loaded."));
  }, [load]);
  async function ensureOwner() {
    if ((await currentUser())?.id !== owner)
      throw new Error("Your account changed. Sign in again before syncing.");
  }
  async function sync(job: LocalJob, choice?: "local" | "cloud" | "duplicate") {
    await ensureOwner();
    const id = owner + ":" + job.id;
    let link = await db.jobLinks.get(id);
    if (!link || choice === "duplicate") {
      link = {
        id,
        owner,
        localId: job.id,
        cloudId: crypto.randomUUID(),
        revision: 0,
        snapshot: "",
      };
      await db.jobLinks.put(link);
    }
    if (choice === "cloud") {
      const cloud = await fetchJob(link.cloudId, owner);
      await db.jobs.put({
        ...fields(cloud),
        id: job.id,
        checksum: await jobChecksum(cloud.description),
        updatedAt: Date.now(),
      });
      await db.jobLinks.put({
        ...link,
        revision: cloud.revision,
        snapshot: snapshot(cloud),
      });
      return;
    }
    if (choice === "local") {
      const cloud = await fetchJob(link.cloudId, owner);
      link = { ...link, revision: cloud.revision };
      await db.jobLinks.put(link);
    }
    if (link.snapshot === snapshot(job) && link.revision > 0) return;
    const revision = Math.max(0, link.revision);
    try {
      const response =
        revision === 0
          ? await api(
              "/jobs",
              "POST",
              {
                ...fields(job),
                clientId: link.cloudId,
              },
              owner,
            )
          : await api(
              "/jobs/" + link.cloudId,
              "PATCH",
              {
                ...fields(job),
                revision,
              },
              owner,
            );
      const result = cloudJobSchema.parse(response);
      await db.jobLinks.put({
        ...link,
        revision: result.revision,
        snapshot: snapshot(result),
      });
    } catch (e) {
      if (
        e instanceof CloudError &&
        e.status === 409 &&
        (e.code === "JOB_CONFLICT" || e.code === "REVISION_CONFLICT")
      ) {
        // Only offer a choice when a real cloud record can be loaded.
        const cloud = await fetchJob(link.cloudId, owner);
        if (snapshot(cloud) === snapshot(job)) {
          await db.jobLinks.put({
            ...link,
            revision: cloud.revision,
            snapshot: snapshot(cloud),
          });
          return;
        }
        await db.jobLinks.put({ ...link, revision: -1 });
      }
      throw e;
    }
  }
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      await refresh();
      await load();
      setMessage("Cloud job action completed.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Cloud job action failed.");
      await load().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  async function unlink(job: LocalJob) {
    const id = owner + ":" + job.id;
    await db.transaction("rw", db.jobLinks, db.jobQueue, async () => {
      await db.jobQueue.delete(id);
      await db.jobLinks.delete(id);
    });
  }
  async function deleteCloud(id: string) {
    await ensureOwner();
    await api("/jobs/" + encodeURIComponent(id), "DELETE", undefined, owner);
    await db.transaction(
      "rw",
      db.jobLinks,
      db.jobQueue,
      db.reviewQueue,
      async () => {
        const links = await db.jobLinks.where("owner").equals(owner).toArray();
        for (const link of links.filter((item) => item.cloudId === id)) {
          await db.jobQueue.delete(link.id);
          await db.reviewQueue
            .where("jobId")
            .equals(link.localId)
            .and((task) => task.owner === owner)
            .delete();
          await db.jobLinks.delete(link.id);
        }
      },
    );
  }
  async function copy(id: string) {
    await ensureOwner();
    const cloud = await fetchJob(id, owner);
    await db.jobs.add({
      ...fields(cloud),
      id: crypto.randomUUID(),
      checksum: await jobChecksum(cloud.description),
      updatedAt: Date.now(),
    });
  }
  return (
    <section className="panel form-stack">
      <h2>Cloud job descriptions</h2>
      <p>
        Select a job to sync. Future edits to linked jobs sync when this account
        is signed in. Unlinking stops future sync without deleting the cloud
        copy.
      </p>
      {jobs.map((job) => (
        <div className="item-editor form-stack" key={job.id}>
          <strong>{job.title || job.company || "Untitled role"}</strong>
          {conflicts.includes(job.id) ? (
            <>
              <p role="alert">This job differs from its cloud version.</p>
              <div className="actions">
                {(["local", "cloud", "duplicate"] as const).map((choice) => (
                  <button
                    className="secondary"
                    disabled={busy}
                    key={choice}
                    onClick={() => {
                      if (window.confirm("Apply this conflict choice?"))
                        void action(() => sync(job, choice));
                    }}
                  >
                    {choice === "duplicate" ? "Duplicate" : "Keep " + choice}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "Sync this job to your account, including future edits?",
                  )
                )
                  void action(() => sync(job));
              }}
            >
              Sync job
            </button>
          )}
          {linked.includes(job.id) && (
            <div className="actions">
              <span>
                {pending.includes(job.id)
                  ? "Update pending"
                  : "Linked to cloud"}
              </span>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Stop syncing this job? The cloud copy will remain.",
                    )
                  )
                    void action(() => unlink(job));
                }}
              >
                Stop sync
              </button>
            </div>
          )}
        </div>
      ))}
      {!!remote.length && (
        <>
          <h3>Saved in cloud</h3>
          {remote.map((job) => (
            <div className="list-row" key={job.id}>
              <span>{job.title || job.company || "Untitled role"}</span>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm("Copy this cloud job to the local library?")
                  )
                    void action(() => copy(job.id));
                }}
              >
                Copy locally
              </button>
              <button
                className="secondary danger"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Delete this cloud job and its cloud reviews? Local copies remain.",
                    )
                  )
                    void action(() => deleteCloud(job.id));
                }}
              >
                Delete cloud job
              </button>
            </div>
          ))}
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
