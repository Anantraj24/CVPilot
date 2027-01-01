import { Link } from "react-router-dom";
import { useState } from "react";
import {
  db,
  defaultSettings,
  exportLocalData,
  downloadFile,
  storageError,
  type Settings,
} from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";
import { clearLocalMetrics, recordFeature } from "../services/productMetrics";
export function SettingsPage() {
  const { settings, refresh } = useWorkspace();
  const [draft, setDraft] = useState(settings);
  const [message, setMessage] = useState("");
  async function save() {
    try {
      await db.settings.put(draft);
      if (!draft.shareUsageMetrics) clearLocalMetrics();
      else if (!settings.shareUsageMetrics)
        void recordFeature("workspace_activated");
      await refresh();
      setMessage("Settings saved.");
    } catch (e) {
      setMessage(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Settings</h1>
        <p>Personalize your local workspace.</p>
      </div>
      <div className="panel form-stack">
        <label>
          Display name
          <input
            maxLength={80}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Career stage
          <select
            value={draft.stage}
            onChange={(e) =>
              setDraft({ ...draft, stage: e.target.value as Settings["stage"] })
            }
          >
            <option value="student">Student</option>
            <option value="job-seeker">Job seeker</option>
            <option value="professional">Professional</option>
          </select>
        </label>
        <label>
          Workspace goal
          <select
            value={draft.goal || ""}
            onChange={(e) =>
              setDraft({
                ...draft,
                goal: e.target.value
                  ? (e.target.value as Settings["goal"])
                  : undefined,
              })
            }
          >
            <option value="">Not selected</option>
            <option value="build">Build a resume</option>
            <option value="compare">Compare with a role</option>
            <option value="organize">Organize my library</option>
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={!!draft.shareUsageMetrics}
            onChange={(e) =>
              setDraft({ ...draft, shareUsageMetrics: e.target.checked })
            }
          />
          Share anonymous feature counts when signed in
        </label>
        <p>
          Optional. Only fixed event names are sent and aggregated by day, never
          resume text, job text or identifiers in the event payload. You can
          turn this off at any time.
        </p>
        <label>
          Theme
          <select
            value={draft.theme}
            onChange={(e) =>
              setDraft({ ...draft, theme: e.target.value as Settings["theme"] })
            }
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <Link className="secondary" to="/app/cloud">
          Cloud account & sync
        </Link>
        {import.meta.env.DEV &&
          ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && (
            <Link className="text-link" to="/app/dev/diagnostics">
              Local development diagnostics
            </Link>
          )}
        <button className="primary" onClick={() => void save()}>
          Save settings
        </button>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
export function PrivacyPage() {
  const { refresh } = useWorkspace();
  const [message, setMessage] = useState("");
  async function exportData() {
    try {
      downloadFile(
        new Blob([JSON.stringify(await exportLocalData(), null, 2)], {
          type: "application/json",
        }),
        "CVPilot-local-data.json",
      );
      setMessage("Local export prepared.");
    } catch (e) {
      setMessage(storageError(e));
    }
  }
  async function clear() {
    if (!window.confirm("Permanently clear all CVPilot data on this device?"))
      return;
    try {
      await db.transaction(
        "rw",
        [
          db.resumes,
          db.versions,
          db.jobs,
          db.analyses,
          db.settings,
          db.syncLinks,
          db.syncQueue,
          db.jobLinks,
          db.jobQueue,
          db.reviewQueue,
        ],
        async () => {
          await Promise.all([
            db.resumes.clear(),
            db.versions.clear(),
            db.jobs.clear(),
            db.analyses.clear(),
            db.settings.clear(),
            db.syncLinks.clear(),
            db.syncQueue.clear(),
            db.jobLinks.clear(),
            db.jobQueue.clear(),
            db.reviewQueue.clear(),
          ]);
          await db.settings.put(defaultSettings);
        },
      );
      clearLocalMetrics();
      await refresh();
      setMessage("Local data cleared.");
    } catch (e) {
      setMessage(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Data & privacy</h1>
        <p>Manage the information stored in this browser.</p>
      </div>
      <section className="panel form-stack">
        <h2>Local workspace</h2>
        <p>
          Resumes, job descriptions and reviews are saved in this browser's
          IndexedDB. Original files are not uploaded. Clearing browser data can
          remove your workspace.
        </p>
        <button className="secondary" onClick={() => void exportData()}>
          Export local data as JSON
        </button>
        <button className="secondary danger" onClick={() => void clear()}>
          Clear local data
        </button>
        <p role="status">{message}</p>
      </section>
    </div>
  );
}
