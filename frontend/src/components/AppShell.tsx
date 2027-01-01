import { NavLink, Outlet, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Files,
  BriefcaseBusiness,
  ScanText,
  Settings2,
  ShieldCheck,
  CircleHelp,
  ArrowUpRight,
  FileText,
} from "lucide-react";
import { Brand } from "./Brand";
import { useWorkspace } from "../storage/WorkspaceContext";
const nav = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/resumes", label: "Resumes", icon: Files },
  { to: "/app/jobs", label: "Job library", icon: BriefcaseBusiness },
  { to: "/app/analyze", label: "Match analysis", icon: ScanText },
];
export function AppShell() {
  const { settings, error, ready, refresh } = useWorkspace();
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Brand />
        <div className="nav-label">Workspace</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <nav className="side-nav" aria-label="Settings navigation">
            <NavLink to="/app/settings">
              <Settings2 size={19} />
              Settings
            </NavLink>
            <NavLink to="/app/privacy">
              <ShieldCheck size={19} />
              Data & privacy
            </NavLink>
            <Link to="/faq">
              <CircleHelp size={19} />
              Help <ArrowUpRight size={14} />
            </Link>
          </nav>
          <div className="local-status">
            <span className="status-dot" />
            <div>
              <strong>Local workspace</strong>
              <small>Stored on this device</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="workspace-header">
          <div className="mobile-brand">
            <Brand />
          </div>
          <div className="header-context">
            <FileText size={17} /> Resume workspace
          </div>
          <div className="header-right">
            <span className="status-dot" /> <span>Local mode</span>
            <Link
              className="avatar"
              to="/app/settings"
              aria-label="Open settings"
            >
              {settings.name ? settings.name[0].toUpperCase() : "C"}
            </Link>
          </div>
        </header>
        <main id="main" className="workspace-content">
          {!ready && <p role="status">Opening your workspace…</p>}
          {error && (
            <div role="alert" className="error-box">
              {error} <button onClick={() => void refresh()}>Retry</button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile workspace navigation">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={20} />
            <span>{label === "Match analysis" ? "Analysis" : label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
