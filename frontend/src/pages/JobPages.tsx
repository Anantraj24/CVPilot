import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
  useParams,
} from "react-router-dom";
import { Plus, ArrowRight, Trash2 } from "lucide-react";
import {
  jobInputSchema,
  jobChecksum,
  extractRequirements,
  type JobInput,
} from "../../../shared/jobs";
import { analyze } from "../../../shared/scoring";
import { db, storageError } from "../storage/workspace";
import { saveEditedJob } from "../services/jobSync";
import { recordFeature } from "../services/productMetrics";
import { queueReview } from "../services/reviewSync";
import { useWorkspace } from "../storage/WorkspaceContext";

export function JobsPage() {
  const { jobs, refresh } = useWorkspace();
  const [error, setError] = useState("");
  async function remove(id: string) {
    if (!window.confirm("Delete this job and its saved analyses?")) return;
    try {
      await db.transaction(
        "rw",
        [db.jobs, db.analyses, db.jobLinks, db.jobQueue, db.reviewQueue],
        async () => {
          await db.reviewQueue.where("jobId").equals(id).delete();
          await db.jobQueue.where("localId").equals(id).delete();
          await db.jobLinks.where("localId").equals(id).delete();
          await db.jobs.delete(id);
          await db.analyses.where("jobId").equals(id).delete();
        },
      );
      await refresh();
    } catch (e) {
      setError(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading row-heading">
        <div>
          <div className="eyebrow">LIBRARY</div>
          <h1>Job descriptions</h1>
          <p>Save the roles you want to compare against.</p>
        </div>
        <Link className="primary" to="/app/jobs/new">
          <Plus size={17} /> Add job
        </Link>
      </div>
      {error && <p role="alert">{error}</p>}
      <section className="panel">
        {jobs.length ? (
          jobs.map((j) => (
            <div className="list-row" key={j.id}>
              <div>
                <strong>{j.title || "Untitled role"}</strong>
                <small>
                  {j.company || "No company"} · {j.location || "No location"}
                </small>
              </div>
              <Link className="text-link" to={"/app/analyze?job=" + j.id}>
                Analyze <ArrowRight size={16} />
              </Link>
              <Link className="secondary" to={"/app/jobs/" + j.id + "/edit"}>
                Edit
              </Link>
              <button
                aria-label={"Delete " + j.title}
                className="icon-button"
                onClick={() => void remove(j.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        ) : (
          <div className="empty">
            <strong>No saved jobs</strong>
            <p>Paste a job description to get started.</p>
          </div>
        )}
      </section>
    </div>
  );
}
const blank: JobInput = {
  company: "",
  title: "",
  location: "",
  description: "",
};
export function JobForm() {
  const { id: editId } = useParams();
  const { jobs } = useWorkspace();
  const existing = jobs.find((j) => j.id === editId);
  const [job, setJob] = useState<JobInput>(blank);
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const { refresh } = useWorkspace();
  const navigate = useNavigate();
  useEffect(() => {
    if (existing)
      setJob({
        title: existing.title,
        company: existing.company,
        location: existing.location,
        description: existing.description,
      });
  }, [existing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const check = jobInputSchema.safeParse(job);
    if (!check.success) {
      setError(
        "Enter a description of at least 30 characters (maximum 30,000).",
      );
      return;
    }
    if (!review) {
      setReview(true);
      setError("");
      return;
    }
    try {
      const checksum = await jobChecksum(job.description);
      const duplicate = await db.jobs
        .where("checksum")
        .equals(checksum)
        .first();
      if (duplicate && duplicate.id !== editId) {
        setError("This description is already in your library.");
        return;
      }
      const id = editId || crypto.randomUUID();
      if (editId) {
        if (!existing) {
          setError("Job not found.");
          return;
        }
        await saveEditedJob({ ...job, id, checksum, updatedAt: Date.now() });
      } else await db.jobs.add({ ...job, id, checksum, updatedAt: Date.now() });
      await refresh();
      navigate("/app/analyze?job=" + id);
    } catch (e) {
      setError(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div className="eyebrow">JOB WORKSPACE</div>
        <h1>{editId ? "Edit job description" : "Add a job description"}</h1>
        <p>Paste the role details. CVPilot extracts requirements locally.</p>
      </div>
      <form className="panel form-stack" onSubmit={submit}>
        {(["title", "company", "location"] as const).map((k) => (
          <label key={k}>
            {k[0].toUpperCase() + k.slice(1)} (optional)
            <input
              maxLength={150}
              value={job[k]}
              onChange={(e) => setJob({ ...job, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Job description
          <textarea
            rows={10}
            required
            minLength={30}
            maxLength={30000}
            value={job.description}
            onChange={(e) => {
              setJob({ ...job, description: e.target.value });
              setReview(false);
            }}
          />
        </label>
        {review && (
          <section>
            <h2>Extracted requirements</h2>
            <ul>
              {extractRequirements(job.description)
                .slice(0, 40)
                .map((r, i) => (
                  <li key={i}>
                    <strong>{r.kind}</strong>: {r.text}
                  </li>
                ))}
            </ul>
          </section>
        )}
        {error && (
          <p role="alert" className="error-box">
            {error}
          </p>
        )}
        <button className="primary">
          {review ? "Save job" : "Review requirements"}
        </button>
      </form>
    </div>
  );
}
export function AnalysisPage() {
  const { resumes, jobs, analyses, refresh, settings } = useWorkspace();
  const [params] = useSearchParams();
  const [resumeId, setResumeId] = useState("");
  const [jobId, setJobId] = useState(params.get("job") || "");
  const [result, setResult] = useState<ReturnType<typeof analyze>>();
  const [source, setSource] = useState<{
    resume: string;
    description: string;
    stage: typeof settings.stage;
  }>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  function run(e: FormEvent) {
    e.preventDefault();
    const r = resumes.find((x) => x.id === resumeId);
    const j = jobs.find((x) => x.id === jobId);
    if (!r || !j) return;
    setResult(analyze(r.content, j.description, settings.stage));
    setSource({
      resume: JSON.stringify(r.content),
      description: j.description,
      stage: settings.stage,
    });
    setSaved(false);
  }
  async function save() {
    if (!result) return;
    try {
      const id = crypto.randomUUID();
      await db.analyses.add({
        id,
        resumeId,
        jobId,
        result,
        createdAt: Date.now(),
      });
      if (source)
        await queueReview(id, resumeId, jobId, source).catch(() => undefined);
      void recordFeature("match_saved");
      await refresh();
      setSaved(true);
    } catch (e) {
      setError(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div className="eyebrow">MATCH WORKSPACE</div>
        <h1>Resume match analysis</h1>
        <p>
          Compare confirmed resume content with a saved role. This is not an
          employer's ATS score.
        </p>
      </div>
      <form className="panel form-stack" onSubmit={run}>
        <label>
          Resume
          <select
            required
            value={resumeId}
            onChange={(e) => {
              setResumeId(e.target.value);
              setResult(undefined);
            }}
          >
            <option value="">Select a resume</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Job description
          <select
            required
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              setResult(undefined);
            }}
          >
            <option value="">Select a job</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title || j.company || "Untitled role"}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button className="primary" disabled={!resumeId || !jobId}>
            Run analysis
          </button>
          <Link className="secondary" to="/app/jobs/new">
            Add job
          </Link>
          <Link className="secondary" to="/app/import">
            Import resume
          </Link>
        </div>
      </form>
      {result && (
        <section className="panel form-stack">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">READINESS SCORE</div>
              <h2 className="score">{result.score} / 100</h2>
              <p>
                Confidence: {result.confidence} · {result.version}
              </p>
            </div>
            <button
              className="secondary"
              disabled={saved}
              onClick={() => void save()}
            >
              {saved ? "Saved" : "Save review"}
            </button>
          </div>
          <p>
            <strong>Matched:</strong>{" "}
            {result.matched.join(", ") || "No dictionary matches"}
          </p>
          <p>
            <strong>Not found:</strong>{" "}
            {result.missing.join(", ") || "None detected"}
          </p>
          {result.findings.map((f) => (
            <div className="finding" key={f.label}>
              <div className="panel-heading">
                <strong>{f.label}</strong>
                <span>
                  {f.score}/{f.max}
                </span>
              </div>
              <progress max={f.max} value={f.score} />
              <p>{f.action}</p>
              {!!f.evidence.length && (
                <small>Evidence: {f.evidence.join(", ")}</small>
              )}
            </div>
          ))}
          <Link className="text-link" to="/methodology">
            Read scoring methodology <ArrowRight size={16} />
          </Link>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      {!!analyses.length && (
        <section className="panel">
          <h2>Saved reviews</h2>
          {analyses.map((a) => (
            <div className="list-row" key={a.id}>
              <span>
                {resumes.find((r) => r.id === a.resumeId)?.title || "Resume"} ·{" "}
                {jobs.find((j) => j.id === a.jobId)?.title || "Role"}
              </span>
              <strong>{a.result.score}/100</strong>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
