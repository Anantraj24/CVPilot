import { useEffect, useState } from "react";
import { liveQuery } from "dexie";
import { z } from "zod";
import { api, currentUser } from "../services/cloudApi";
import { db } from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";
import { setReviewSync, drainReviewSync } from "../services/reviewSync";

export function CloudReviews({ owner }: { owner: string }) {
  const { analyses, resumes, jobs, settings, refresh } = useWorkspace();
  const [cloudReviews, setCloudReviews] = useState<
    { id: string; score: number; createdAt: number }[]
  >([]);
  const [queueStatus, setQueueStatus] = useState<
    { id: string; blocked?: string }[]
  >([]);
  useEffect(() => {
    const subscription = liveQuery(() =>
      db.reviewQueue.where("owner").equals(owner).toArray(),
    ).subscribe({
      next: setQueueStatus,
      error: () => setMessage("Could not load the review queue."),
    });
    return () => subscription.unsubscribe();
  }, [owner]);
  async function loadCloudReviews() {
    const rows = z
      .array(
        z.object({ id: z.string(), score: z.number(), createdAt: z.number() }),
      )
      .parse(await api("/analyses", "GET", undefined, owner));
    setCloudReviews(rows);
  }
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
  useEffect(() => {
    void loadCloudReviews().catch(() =>
      setMessage("Cloud reviews could not be loaded."),
    );
    // Reload when a local review is added.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, analyses]);

  async function removeReview(id: string) {
    setBusy(true);
    try {
      if ((await currentUser())?.id !== owner)
        throw new Error("Your account changed. Sign in again.");
      await api(
        "/analyses/" + encodeURIComponent(id),
        "DELETE",
        undefined,
        owner,
      );
      await loadCloudReviews();
      setMessage("Cloud review deleted.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not delete cloud review.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function create(resumeId: string, jobId: string) {
    setBusy(true);
    setMessage("");
    try {
      if ((await currentUser())?.id !== owner)
        throw new Error("Your account changed. Sign in again.");
      await api("/analyses", "POST", { resumeId, jobId }, owner);
      setMessage("Cloud review saved using the current cloud versions.");
      await loadCloudReviews();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save review.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel form-stack">
      <h2>Cloud match reviews</h2>
      <label className="check-label">
        <input
          type="checkbox"
          checked={!!settings.reviewSyncOwners?.includes(owner)}
          disabled={busy}
          onChange={(e) => {
            const enabled = e.target.checked;
            setBusy(true);
            void setReviewSync(owner, enabled)
              .then(refresh)
              .then(() => {
                setMessage(
                  enabled
                    ? "Future saved reviews will sync when their linked sources match."
                    : "Automatic review sync stopped.",
                );
              })
              .catch((error: unknown) =>
                setMessage(
                  error instanceof Error
                    ? error.message
                    : "Could not update preference.",
                ),
              )
              .finally(() => setBusy(false));
          }}
        />
        Automatically sync future saved reviews for this account
      </label>
      <p>
        Only reviews with linked, matching cloud sources are queued. Turning
        this off removes pending uploads.
      </p>
      {!!queueStatus.length && (
        <div role="status">
          <p>{queueStatus.length} queued review(s)</p>
          {queueStatus.map((task) => (
            <div className="list-row" key={task.id}>
              <span>{task.blocked || "Review waiting for source sync."}</span>
              <button
                className="secondary"
                onClick={() => void db.reviewQueue.delete(task.id)}
              >
                Remove from queue
              </button>
            </div>
          ))}
          <button
            className="secondary"
            onClick={() =>
              void drainReviewSync().then(() => setMessage("Retry requested."))
            }
          >
            Retry queue
          </button>
        </div>
      )}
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
      <h3>Saved cloud reviews</h3>
      {cloudReviews.length ? (
        cloudReviews.map((review) => (
          <div className="list-row" key={review.id}>
            <span>
              {review.score}/100 ·{" "}
              {new Date(review.createdAt).toLocaleDateString()}
            </span>
            <button
              className="secondary danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Permanently delete this cloud review?"))
                  void removeReview(review.id);
              }}
            >
              Delete cloud review
            </button>
          </div>
        ))
      ) : (
        <p>No cloud reviews saved.</p>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
