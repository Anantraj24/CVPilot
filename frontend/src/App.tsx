import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { PublicLayout, LandingPage, InfoPage } from "./pages/PublicPages";

const FeedbackPage = lazy(() =>
  import("./pages/FeedbackPage").then((m) => ({ default: m.FeedbackPage })),
);
const DevToolsPage = lazy(() =>
  import("./pages/DevToolsPage").then((m) => ({ default: m.DevToolsPage })),
);
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const ResumeLibrary = lazy(() =>
  import("./pages/ResumePages").then((m) => ({ default: m.ResumeLibrary })),
);
const ResumeEditor = lazy(() =>
  import("./pages/ResumePages").then((m) => ({ default: m.ResumeEditor })),
);
const NewResume = lazy(() =>
  import("./pages/ResumePages").then((m) => ({ default: m.NewResume })),
);
const ImportPage = lazy(() =>
  import("./pages/ImportPage").then((m) => ({ default: m.ImportPage })),
);
const JobsPage = lazy(() =>
  import("./pages/JobPages").then((m) => ({ default: m.JobsPage })),
);
const JobForm = lazy(() =>
  import("./pages/JobPages").then((m) => ({ default: m.JobForm })),
);
const AnalysisPage = lazy(() =>
  import("./pages/JobPages").then((m) => ({ default: m.AnalysisPage })),
);
const CloudPage = lazy(() =>
  import("./pages/CloudPage").then((m) => ({ default: m.CloudPage })),
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPages").then((m) => ({ default: m.SettingsPage })),
);
const PrivacyPage = lazy(() =>
  import("./pages/SettingsPages").then((m) => ({ default: m.PrivacyPage })),
);
export default function App() {
  return (
    <Suspense fallback={<p role="status">Opening page…</p>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          {["methodology", "privacy", "terms", "faq", "changelog"].map(
            (page) => (
              <Route
                key={page}
                path={page}
                element={<InfoPage page={page} />}
              />
            ),
          )}
        </Route>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="resumes" element={<ResumeLibrary />} />
          <Route path="resumes/:id" element={<ResumeEditor />} />
          <Route path="new" element={<NewResume />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/new" element={<JobForm />} />
          <Route path="jobs/:id/edit" element={<JobForm />} />
          <Route path="analyze" element={<AnalysisPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="cloud" element={<CloudPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          {import.meta.env.DEV && (
            <Route path="dev/diagnostics" element={<DevToolsPage />} />
          )}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
