import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Command } from "lucide-react";

const actions = [
  { label: "Import resume", to: "/app/import" },
  { label: "Create resume", to: "/app/new" },
  { label: "Add job description", to: "/app/jobs/new" },
  { label: "Run match analysis", to: "/app/analyze" },
  { label: "Cloud sync", to: "/app/cloud" },
  { label: "Settings", to: "/app/settings" },
];

export function QuickActions() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setQuery("");
      }}
    >
      <Dialog.Trigger asChild>
        <button
          className="icon-button"
          aria-label="Quick actions"
          title="Quick actions (Ctrl or Cmd + K)"
        >
          <Command size={17} />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content form-stack">
          <Dialog.Title>Quick actions</Dialog.Title>
          <Dialog.Description>Find a workspace action.</Dialog.Description>
          <label>
            Search actions
            <input value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <div className="form-stack">
            {actions
              .filter((action) =>
                action.label.toLowerCase().includes(query.toLowerCase().trim()),
              )
              .map((action) => (
                <Dialog.Close key={action.to} asChild>
                  <Link className="secondary" to={action.to}>
                    {action.label}
                  </Link>
                </Dialog.Close>
              ))}
            {!actions.some((action) =>
              action.label.toLowerCase().includes(query.toLowerCase().trim()),
            ) && <p role="status">No matching actions.</p>}
          </div>
          <Dialog.Close asChild>
            <button className="secondary">Close</button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
