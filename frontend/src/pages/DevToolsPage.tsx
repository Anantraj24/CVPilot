import { useState } from "react";
import {
  Button,
  Card,
  IconButton,
  Notice,
  Overlay,
  TabExample,
  ToastExample,
} from "../components/ui/Controls";
import { Plus } from "lucide-react";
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
      <Card title="Control gallery">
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
        <div className="actions">
          <Button variant="primary">Primary</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Example add">
            <Plus size={16} />
          </IconButton>
          <span className="ui-badge">Badge</span>
          <span className="avatar" aria-label="Example avatar">
            E
          </span>
        </div>
        <TabExample />
        <div className="actions">
          <Overlay title="Example dialog">
            <p>Dialog content</p>
          </Overlay>
          <Overlay title="Example drawer" drawer>
            <p>Drawer content</p>
          </Overlay>
          <ToastExample />
        </div>
        <details>
          <summary>Dropdown menu</summary>
          <Button>Example option</Button>
        </details>
        <p>
          <span title="A native tooltip">Tooltip example</span>
        </p>
        <div
          className="ui-skeleton"
          aria-label="Loading example"
          role="status"
        />
        <Notice kind="empty">No saved items yet.</Notice>
        <Notice kind="error">Example error message.</Notice>
      </Card>
    </div>
  );
}
