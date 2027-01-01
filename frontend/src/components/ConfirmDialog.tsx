import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
export function ConfirmDialog({
  trigger,
  title,
  description,
  phrase,
  onConfirm,
}: {
  trigger: string;
  title: string;
  description: string;
  phrase: string;
  onConfirm: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false),
    [value, setValue] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      setOpen(false);
      setValue("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!busy) {
          setOpen(v);
          setValue("");
          setError("");
        }
      }}
    >
      <Dialog.Trigger asChild>
        <button className="secondary danger">{trigger}</button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content form-stack">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          <label>
            Type {phrase} to confirm
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
            />
          </label>
          {error && (
            <p role="alert" className="error-box">
              {error}
            </p>
          )}
          <div className="actions">
            <Dialog.Close asChild>
              <button className="secondary" disabled={busy}>
                Cancel
              </button>
            </Dialog.Close>
            <button
              className="primary"
              disabled={busy || value !== phrase}
              onClick={() => void confirm()}
            >
              {busy ? "Working…" : "Confirm deletion"}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
