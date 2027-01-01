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
export function DashboardPage() {
  const { settings, resumes, jobs, analyses } = useWorkspace();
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
