import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowRight,
  LockKeyhole,
  ScanText,
  FileCheck2,
  PencilLine,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { useEffect } from "react";
export function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="public-layout">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="public-header">
        <Brand />
        <nav aria-label="Public navigation">
          <NavLink to="/methodology">Methodology</NavLink>
          <NavLink to="/privacy">Privacy</NavLink>
          <NavLink to="/faq">FAQ</NavLink>
        </nav>
        <Link className="primary" to="/app">
          Open workspace <ArrowRight size={16} />
        </Link>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="public-footer">
        <Brand />
        <div>
          <Link to="/methodology">Methodology</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/changelog">Changelog</Link>
          <Link to="/feedback">Feedback</Link>
        </div>
      </footer>
    </div>
  );
}
export function LandingPage() {
  return (
    <>
      <section className="landing-hero">
        <div>
          <div className="eyebrow accent-text">THE RESUME WORKSPACE</div>
          <h1>
            Make your experience
            <br />
            easier to see.
          </h1>
          <p>
            Review your resume against a role, understand the gaps and make
            edits with evidence. Your original files stay on your device.
          </p>
          <div className="actions">
            <Link className="primary" to="/app/import">
              Try locally <ArrowRight size={18} />
            </Link>
            <Link className="secondary" to="/methodology">
              How scoring works
            </Link>
          </div>
        </div>
        <div
          className="landing-sheet"
          aria-label="Illustration of a resume review"
        >
          <div className="sheet-top">
            <span className="sheet-dot" />
            <span>Resume review</span>
          </div>
          <div className="sheet-title">A clearer first draft</div>
          <div className="paper-line wide" />
          <div className="paper-line wide" />
          <div className="paper-line short" />
          <div className="sheet-rule" />
          <div className="sheet-row">
            <FileCheck2 size={20} /> Structured content
          </div>
          <div className="sheet-row">
            <ScanText size={20} /> Evidence-based review
          </div>
          <div className="sheet-row">
            <LockKeyhole size={20} /> Local file processing
          </div>
        </div>
      </section>
      <section className="landing-steps">
        <h2>From document to a considered draft</h2>
        <div className="stat-grid">
          {[
            {
              icon: FileCheck2,
              title: "1. Import and review",
              text: "Check the fields extracted from a digital PDF or DOCX.",
            },
            {
              icon: ScanText,
              title: "2. Compare a role",
              text: "Paste a job description for a transparent readiness breakdown.",
            },
            {
              icon: PencilLine,
              title: "3. Edit and export",
              text: "Refine your own facts and export a single-column resume.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div className="stat-card" key={title}>
              <span className="icon-box">
                <Icon size={20} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
const content: Record<string, { title: string; paragraphs: string[] }> = {
  methodology: {
    title: "Scoring methodology",
    paragraphs: [
      "CVPilot's ats-readiness-v1 is a deterministic estimate, not an official ATS score. It does not predict a hiring decision.",
      "The score combines skill coverage (25), responsibility alignment (20), keyword coverage (15), achievement quality (15), formatting (10), completeness (10) and readability (5). Each result includes evidence and a suggested action.",
      "Matching uses a curated dictionary and text overlap. It can miss synonyms or misread context. Only add skills and outcomes you can substantiate.",
    ],
  },
  privacy: {
    title: "Privacy",
    paragraphs: [
      "Original PDF and DOCX files are processed in your browser. Local workspace data is stored in IndexedDB on this device.",
      "Cloud synchronization, when configured, requires sign-in and an explicit choice to upload structured data. Original files are never uploaded. Use Data & privacy to export or clear local data.",
      "Optional feature metrics are off by default. If enabled, fixed event names are counted locally and, when signed in, aggregated by day on the server. Resume and job text are not included. Turn this off in Settings at any time.",
      "Browser storage is not a backup. Clearing site data can remove your workspace.",
    ],
  },
  terms: {
    title: "Terms of use",
    paragraphs: [
      "CVPilot is a writing and review tool. Scores are informational and do not guarantee employment or reproduce an employer's screening system.",
      "You are responsible for reviewing the accuracy of your resume and only including information you have permission to use.",
    ],
  },
  faq: {
    title: "Frequently asked questions",
    paragraphs: [
      "Do I need an account? No. The local workspace works without signing in.",
      "Can I import a scanned PDF? Scanned documents without selectable text are not supported. Use a text-based PDF or DOCX.",
      "Does CVPilot invent experience? No. Edit and verify your own facts; a missing skill is a question to consider, not a claim.",
      "Where is my data? Guest data is in this browser's IndexedDB. Export a backup from Data & privacy.",
    ],
  },
  changelog: {
    title: "Changelog",
    paragraphs: [
      "Development preview: local resume workspace, deterministic matching and structured editing. Cloud and local AI release gates are tracked in the project documentation.",
    ],
  },
};
export function InfoPage({ page }: { page: string }) {
  const data = content[page];
  return (
    <article className="info-page">
      <div className="eyebrow">CVPILOT GUIDE</div>
      <h1>{data.title}</h1>
      {data.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <Link className="text-link" to="/app">
        Open workspace <ArrowRight size={16} />
      </Link>
    </article>
  );
}
