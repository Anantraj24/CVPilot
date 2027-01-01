import { CloudReviews } from "../components/CloudReviews";
import { CloudJobs } from "../components/CloudJobs";
import { CloudPrivacy } from "../components/CloudPrivacy";
import { CloudUsage } from "../components/CloudUsage";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Cloud, LogIn, LogOut, RefreshCw, Download } from "lucide-react";
import {
  api,
  currentUser,
  fetchCloudResume,
  signInGoogle,
  signOut,
} from "../services/cloudApi";
import {
  drainSync,
  queueResume,
  resolveConflict,
  setSyncOwner,
} from "../services/syncManager";
import { db, saveResume } from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";

const configSchema = z.object({ googleEnabled: z.boolean() });
const listSchema = z.array(
  z.object({ id: z.string(), title: z.string(), revision: z.number() }),
);
type User = Awaited<ReturnType<typeof currentUser>>;
export function CloudPage() {
  const { resumes, refresh } = useWorkspace();
  const [user, setUser] = useState<User>(null),
    [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""),
    [remote, setRemote] = useState<z.infer<typeof listSchema>>([]);
  const [links, setLinks] = useState<
    {
      localId: string;
      revision: number;
      cloudId: string;
      conflict: boolean;
      pending: boolean;
    }[]
  >([]);
  async function load() {
    try {
      const config = configSchema.parse(await api("/config/public"));
      setEnabled(config.googleEnabled);
      if (!config.googleEnabled) {
        setUser(null);
        setSyncOwner(null);
        return;
      }
      const u = await currentUser();
      setUser(u);
      setSyncOwner(u?.id ?? null);
      if (!u) {
        setRemote([]);
        setLinks([]);
        return;
      }
      await drainSync();
      setRemote(
        listSchema.parse(await api("/resumes", "GET", undefined, u.id)),
      );
      const all = await db.syncLinks.where("owner").equals(u.id).toArray();
      setLinks(
        await Promise.all(
          all.map(async (l) => {
            const task = await db.syncQueue.get(l.id);
            return { ...l, conflict: !!task?.conflict, pending: !!task };
          }),
        ),
      );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Cloud connection unavailable.",
      );
    }
  }
  useEffect(() => {
    void load();
    return () => {};
  }, []);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await fn();
      await refresh();
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  async function upload(id: string) {
    if (!user) return;
    const item = await db.resumes.get(id);
    if (!item) return;
    if (
      !window.confirm(
        "Sync this structured resume to your Google account? Future edits will also sync when signed in.",
      )
    )
      return;
    await queueResume(item, user.id);
    await drainSync();
    setMessage("Sync requested. Check the status below.");
  }
  async function deleteCloudResume(id: string) {
    if (!user || (await currentUser())?.id !== user.id)
      throw new Error("Your account changed. Sign in again.");
    await api(
      "/resumes/" + encodeURIComponent(id),
      "DELETE",
      undefined,
      user.id,
    );
    const owner = user.id;
    await db.transaction(
      "rw",
      [db.syncLinks, db.syncQueue, db.reviewQueue],
      async () => {
        const links = await db.syncLinks.where("owner").equals(owner).toArray();
        for (const link of links.filter((item) => item.cloudId === id)) {
          await db.syncQueue.delete(link.id);
          await db.reviewQueue
            .where("resumeId")
            .equals(link.localId)
            .and((task) => task.owner === owner)
            .delete();
          await db.syncLinks.delete(link.id);
        }
      },
    );
    setMessage("Cloud resume deleted. Local copies remain.");
  }
  async function pull(id: string) {
    const record = await fetchCloudResume(id, user?.id);
    if (!window.confirm("Copy this cloud resume into your local library?"))
      return;
    await saveResume(
      {
        id: crypto.randomUUID(),
        title: record.title,
        content: record.content,
        updatedAt: Date.now(),
      },
      true,
    );
    setMessage("Cloud resume copied to this device.");
  }
  async function resolve(id: string, choice: "local" | "cloud" | "duplicate") {
    if (!user || !window.confirm("Apply this conflict choice?")) return;
    await resolveConflict(id, user.id, choice);
    setMessage("Conflict choice applied.");
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div className="eyebrow">ACCOUNT</div>
        <h1>Cloud workspace</h1>
        <p>
          Cloud sync is optional. Only structured resumes you select are
          uploaded automatically. Jobs and reviews have separate controls below.
        </p>
      </div>
      {message && (
        <p role="status" className="panel">
          {message}
        </p>
      )}
      <section className="panel form-stack">
        <span className="icon-box">
          <Cloud size={20} />
        </span>
        <h2>{user ? "Signed in as " + user.name : "Google sign-in"}</h2>
        {user ? (
          <>
            <p>{user.email}</p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  await signOut();
                  setSyncOwner(null);
                  setUser(null);
                  setLinks([]);
                  setRemote([]);
                })
              }
            >
              <LogOut size={16} /> Sign out
            </button>
          </>
        ) : (
          <>
            <p>
              {enabled
                ? "Sign in to sync selected resumes across devices."
                : "Google sign-in is not configured on this server. Local editing remains available."}
            </p>
            <button
              className="primary"
              disabled={!enabled || busy}
              onClick={() => void action(signInGoogle)}
            >
              <LogIn size={16} /> Sign in with Google
            </button>
          </>
        )}
      </section>
      {user && (
        <>
          <CloudUsage owner={user.id} />
          <section className="panel form-stack">
            <div className="panel-heading">
              <h2>Local resumes</h2>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void action(load)}
              >
                <RefreshCw size={16} /> Refresh
              </button>
            </div>
            {!resumes.length && <p>No local resumes yet.</p>}
            {resumes.map((r) => {
              const link = links.find((l) => l.localId === r.id);
              return (
                <div className="item-editor form-stack" key={r.id}>
                  <strong>{r.title}</strong>
                  {link?.conflict ? (
                    <>
                      <p role="alert">
                        Cloud and local versions differ. Choose how to resolve
                        this.
                      </p>
                      <div className="actions">
                        {(["local", "cloud", "duplicate"] as const).map(
                          (choice) => (
                            <button
                              key={choice}
                              className="secondary"
                              disabled={busy}
                              onClick={() =>
                                void action(() => resolve(r.id, choice))
                              }
                            >
                              {choice === "duplicate"
                                ? "Duplicate"
                                : "Keep " + choice}
                            </button>
                          ),
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p>
                        {link?.pending
                          ? "Sync pending"
                          : link
                            ? "Sync enabled"
                            : "Not synced"}
                      </p>
                      {!link && (
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() => void action(() => upload(r.id))}
                        >
                          Enable sync
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </section>
          <section className="panel form-stack">
            <h2>Cloud resumes</h2>
            {remote.length ? (
              remote.map((r) => (
                <div className="list-row" key={r.id}>
                  <span>
                    {r.title} · v{r.revision}
                  </span>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => void action(() => pull(r.id))}
                  >
                    <Download size={16} /> Copy locally
                  </button>
                  <button
                    className="secondary danger"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Delete this cloud resume and its cloud reviews? Local copies remain.",
                        )
                      )
                        void action(() => deleteCloudResume(r.id));
                    }}
                  >
                    Delete cloud resume
                  </button>
                </div>
              ))
            ) : (
              <p>No cloud resumes yet.</p>
            )}
          </section>
          <CloudJobs owner={user.id} />
          <CloudReviews owner={user.id} />
          <CloudPrivacy
            owner={user.id}
            onDeleted={() => {
              setSyncOwner(null);
              setUser(null);
              setLinks([]);
              setRemote([]);
              setMessage("Cloud account deleted. Local copies remain.");
            }}
          />
        </>
      )}
    </div>
  );
}
