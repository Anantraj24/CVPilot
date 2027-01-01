import { FeedbackPage } from "./pages/FeedbackPage";
import { DevToolsPage } from "./pages/DevToolsPage";
import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { PublicLayout, LandingPage, InfoPage } from "./pages/PublicPages";
import { DashboardPage } from "./pages/DashboardPage";
import { ResumeLibrary, NewResume, ResumeEditor } from "./pages/ResumePages";
import { ImportPage } from "./pages/ImportPage";
import { JobsPage, JobForm, AnalysisPage } from "./pages/JobPages";
import { CloudPage } from "./pages/CloudPage";
import { SettingsPage, PrivacyPage } from "./pages/SettingsPages";
export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        {["methodology", "privacy", "terms", "faq", "changelog"].map((page) => (
          <Route key={page} path={page} element={<InfoPage page={page} />} />
        ))}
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
  );
}
