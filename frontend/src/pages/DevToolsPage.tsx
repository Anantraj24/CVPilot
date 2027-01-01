import { useState } from "react";
import { clearLocalMetrics, localMetrics } from "../services/productMetrics";
import { ConfirmDialog } from "../components/ConfirmDialog";

export function DevToolsPage() {
  const [counts, setCounts] = useState(localMetrics);
  if (
    !import.meta.env.DEV ||
    !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
  )
    return (
      <p role="alert">Diagnostics are available only in local development.</p>
    );
  return (
    <div className="page-stack">
      <section className="panel form-stack">
        <h1>Local diagnostics</h1>
        <p>
          Only this browser's opt-in aggregate counts are shown. No server
          records are exposed.
        </p>
        <pre className="source-text">{JSON.stringify(counts, null, 2)}</pre>
        <ConfirmDialog
          trigger="Clear local counts"
          title="Clear local metrics?"
          description="This removes counts stored in this browser, not server aggregates."
          phrase="CLEAR"
          onConfirm={async () => {
            clearLocalMetrics();
            setCounts({});
          }}
        />
      </section>
      <section className="panel form-stack">
        <h2>Control gallery</h2>
        <p>Development-only examples of workspace controls.</p>
        <label>
          Text input
          <input placeholder="Example text" />
        </label>
        <label>
          Text area
          <textarea rows={2} />
        </label>
        <label>
          Select
          <select>
            <option>First option</option>
            <option>Second option</option>
          </select>
        </label>
        <label className="check-label">
          <input type="checkbox" /> Checkbox
        </label>
        <fieldset>
          <legend>Radio group</legend>
          <label>
            <input type="radio" name="example" defaultChecked /> First
          </label>
          <label>
            <input type="radio" name="example" /> Second
          </label>
        </fieldset>
        <label>
          Progress
          <progress value={60} max={100} />
        </label>
        <div className="actions">
          <button className="primary" onClick={() => setCounts(localMetrics())}>
            Refresh counts
          </button>
          <button className="secondary" onClick={() => setCounts({})}>
            Clear display
          </button>
        </div>
        <p role="status">
          Status and error text use the same semantic styles as product pages.
        </p>
      </section>
    </div>
  );
}
