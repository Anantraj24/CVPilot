import { Link } from "react-router-dom";
import {
  ArrowRight,
  FileUp,
  FileText,
  ScanText,
  BriefcaseBusiness,
  LockKeyhole,
  Plus,
  Clock3,
} from "lucide-react";
import { useWorkspace } from "../storage/WorkspaceContext";
import { useState } from "react";
import { db, storageError } from "../storage/workspace";
export function DashboardPage() {
  const { settings, resumes, jobs, analyses, refresh, ready } = useWorkspace();
  const [message, setMessage] = useState("");
  const [scoreResume, setScoreResume] = useState("");
  const steps = [
    { label: "Add a resume", done: resumes.length > 0, to: "/app/import" },
    {
      label: "Save a job description",
      done: jobs.length > 0,
      to: "/app/jobs/new",
    },
    {
      label: "Run a match review",
      done: analyses.length > 0,
      to: "/app/analyze",
    },
  ];
  async function toggleGuide() {
    try {
      await db.settings.put({
        ...settings,
        hideGettingStarted: !settings.hideGettingStarted,
      });
      await refresh();
      setMessage("");
    } catch (e) {
      setMessage(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR WORKSPACE</div>
          <h1>
            {settings.name
              ? "Welcome back, " + settings.name
              : "Resume workspace"}
          </h1>
          <p>
            Keep your resumes, job descriptions and match reviews in one place.
          </p>
        </div>
      </div>
      {ready && (
        <section className="panel form-stack" aria-labelledby="getting-started">
          <div className="panel-heading">
            <div>
              <h2 id="getting-started">Getting started</h2>
              <p>
                {steps.filter((step) => step.done).length} of 3 steps complete
              </p>
            </div>
            <button className="secondary" onClick={() => void toggleGuide()}>
              {settings.hideGettingStarted ? "Show guide" : "Hide guide"}
            </button>
          </div>
          {!settings.hideGettingStarted && !settings.goal && (
            <p>
              Choose a workspace goal in{" "}
              <Link className="text-link" to="/app/settings">
                Settings
              </Link>{" "}
              to personalize your next step.
            </p>
          )}
          {!settings.hideGettingStarted && settings.goal && (
            <p>
              Suggested next step:{" "}
              <Link
                className="text-link"
                to={
                  settings.goal === "build"
                    ? "/app/new"
                    : settings.goal === "compare"
                      ? "/app/analyze"
                      : "/app/resumes"
                }
              >
                {settings.goal === "build"
                  ? "Create a resume"
                  : settings.goal === "compare"
                    ? "Compare a role"
                    : "Open resume library"}
              </Link>
            </p>
          )}
          {!settings.hideGettingStarted && (
            <ol className="guide-steps">
              {steps.map((step) => (
                <li key={step.label}>
                  <span>{step.label}</span>
                  {step.done ? (
                    <strong>Complete</strong>
                  ) : (
                    <Link className="text-link" to={step.to}>
                      Start <ArrowRight size={16} />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          )}
          {message && <p role="alert">{message}</p>}
        </section>
      )}
      <section className="desk-hero">
        <div className="desk-copy">
          <div className="eyebrow accent-text">START HERE</div>
          <h2>
            Put your resume
            <br />
            to work.
          </h2>
          <p>
            Import a resume, check the details and see how your experience lines
            up with a role.
          </p>
          <div className="actions">
            <Link className="primary" to="/app/import">
              <FileUp size={18} /> Import resume
            </Link>
            <Link className="secondary" to="/app/new">
              Create manually
            </Link>
          </div>
        </div>
        <div className="paper-visual" aria-hidden="true">
          <div className="paper-back" />
          <div className="paper">
            <div className="paper-head" />
            <div className="paper-sub" />
            <div className="paper-line wide" />
            <div className="paper-line" />
            <div className="paper-section" />
            <div className="paper-line wide" />
            <div className="paper-line wide" />
            <div className="paper-line short" />
            <div className="paper-section" />
            <div className="paper-line wide" />
            <div className="paper-line" />
          </div>
        </div>
      </section>
      <div className="section-heading">
        <div>
          <h2>Workspace at a glance</h2>
          <p>Your saved work on this device.</p>
        </div>
      </div>
      <div className="stat-grid">
        {[
          {
            label: "Resumes",
            count: resumes.length,
            icon: FileText,
            to: "/app/resumes",
          },
          {
            label: "Job descriptions",
            count: jobs.length,
            icon: BriefcaseBusiness,
            to: "/app/jobs",
          },
          {
            label: "Match reviews",
            count: analyses.length,
            icon: ScanText,
            to: "/app/analyze",
          },
        ].map(({ label, count, icon: Icon, to }) => (
          <Link className="stat-card" key={label} to={to}>
            <span className="icon-box">
              <Icon size={20} />
            </span>
            <strong>{count}</strong>
            <span>{label}</span>
            <ArrowRight className="card-arrow" size={17} />
          </Link>
        ))}
      </div>
      {!!analyses.length && (
        <section className="panel form-stack" aria-labelledby="recent-scores">
          <div>
            <h2 id="recent-scores">Recent match scores</h2>
            <p>
              Latest local reviews, newest first. Scores can refer to different
              roles and are not employer ATS scores.
            </p>
          </div>
          <label>
            Filter by resume
            <select
              value={scoreResume}
              onChange={(e) => setScoreResume(e.target.value)}
            >
              <option value="">All resumes</option>
              {resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.title}
                </option>
              ))}
            </select>
          </label>
          <ol className="score-history">
            {analyses
              .filter(
                (review) => !scoreResume || review.resumeId === scoreResume,
              )
              .slice(0, 8)
              .map((review) => (
                <li key={review.id}>
                  <div>
                    <strong>
                      {jobs.find((job) => job.id === review.jobId)?.title ||
                        "Saved review"}
                    </strong>
                    <small>
                      {new Date(review.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  <meter
                    min={0}
                    max={100}
                    value={review.result.score}
                    aria-label="Match score"
                  />
                  <span>{review.result.score}/100</span>
                </li>
              ))}
          </ol>
        </section>
      )}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent resumes</h2>
            <p>Pick up where you left off.</p>
          </div>
          <Link className="text-link" to="/app/resumes">
            View library <ArrowRight size={16} />
          </Link>
        </div>
        {resumes.length ? (
          <div className="list">
            {resumes.slice(0, 4).map((r) => (
              <Link className="list-row" key={r.id} to={"/app/resumes/" + r.id}>
                <span className="icon-box">
                  <FileText size={18} />
                </span>
                <div>
                  <strong>{r.title}</strong>
                  <small>
                    <Clock3 size={13} />{" "}
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </small>
                </div>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">
            <span className="icon-box">
              <FileText size={22} />
            </span>
            <strong>No resumes yet</strong>
            <p>Import a file or create a blank resume to start your library.</p>
            <Link className="secondary" to="/app/new">
              <Plus size={16} /> Create resume
            </Link>
          </div>
        )}
      </section>
      <section className="panel form-stack">
        <div className="panel-heading">
          <h2>Recent target jobs</h2>
          <Link className="text-link" to="/app/jobs">
            Job library <ArrowRight size={16} />
          </Link>
        </div>
        {jobs.length ? (
          jobs.slice(0, 4).map((job) => (
            <Link
              className="list-row"
              key={job.id}
              to={"/app/analyze?job=" + job.id}
            >
              <div>
                <strong>{job.title || "Untitled role"}</strong>
                <small>{job.company || "No company"}</small>
              </div>
              <ArrowRight size={16} />
            </Link>
          ))
        ) : (
          <p>
            No target jobs saved yet.{" "}
            <Link className="text-link" to="/app/jobs/new">
              Add a job
            </Link>
          </p>
        )}
      </section>
      <section className="panel form-stack">
        <h2>Local AI readiness</h2>
        <p>
          {"gpu" in navigator
            ? "This browser exposes WebGPU. Model compatibility still needs to be checked in the editor."
            : "WebGPU was not detected. Manual editing and rule-based suggestions remain available."}
        </p>
        <Link className="secondary" to="/app/resumes">
          Open resume library
        </Link>
      </section>
      <div className="privacy-note">
        <LockKeyhole size={18} />
        <span>
          Original files stay on this device. Review privacy settings before
          enabling cloud sync.
        </span>
      </div>
    </div>
  );
}
