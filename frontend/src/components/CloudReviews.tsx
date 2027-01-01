import { useEffect, useState } from "react";
import { api, currentUser } from "../services/cloudApi";
import { db } from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";

export function CloudReviews({ owner }: { owner: string }) {
  const { analyses, resumes, jobs } = useWorkspace();
  const [eligible, setEligible] = useState<
    { id: string; resumeId: string; jobId: string; label: string }[]
  >([]);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.all([
      db.syncLinks.where("owner").equals(owner).toArray(),
      db.jobLinks.where("owner").equals(owner).toArray(),
    ])
      .then(([rs, js]) => {
        if (!active) return;
        setEligible(
          analyses.flatMap((a) => {
            const r = rs.find(
                (l) => l.localId === a.resumeId && l.revision > 0,
              ),
              j = js.find((l) => l.localId === a.jobId && l.revision > 0);
            return r && j
              ? [
                  {
                    id: a.id,
                    resumeId: r.cloudId,
                    jobId: j.cloudId,
                    label:
                      (resumes.find((x) => x.id === a.resumeId)?.title ||
                        "Resume") +
                      " · " +
                      (jobs.find((x) => x.id === a.jobId)?.title || "Job"),
                  },
                ]
              : [];
          }),
        );
      })
      .catch(() => {
        if (active) setMessage("Could not load linked reviews.");
      });
    return () => {
      active = false;
    };
  }, [owner, analyses, resumes, jobs]);
  async function create(resumeId: string, jobId: string) {
    setBusy(true);
    setMessage("");
    try {
      if ((await currentUser())?.id !== owner)
        throw new Error("Your account changed. Sign in again.");
      await api("/analyses", "POST", { resumeId, jobId }, owner);
      setMessage("Cloud review saved using the current cloud versions.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save review.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel form-stack">
      <h2>Cloud match reviews</h2>
      <p>
        Save a new analysis of the current cloud resume and job versions. Local
        edits are not uploaded by this action.
      </p>
      {!eligible.length && <p>Sync a resume and its matching job first.</p>}
      {eligible.map((a) => (
        <div className="list-row" key={a.id}>
          <span>{a.label}</span>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Analyze the current cloud versions?"))
                void create(a.resumeId, a.jobId);
            }}
          >
            Save cloud review
          </button>
        </div>
      ))}
      <p role="status">{message}</p>
    </section>
  );
}
