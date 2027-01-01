import { useState } from "react";
import { api } from "../services/cloudApi";
import { db, downloadFile } from "../storage/workspace";
import { ConfirmDialog } from "./ConfirmDialog";
export function CloudPrivacy({
  owner,
  onDeleted,
}: {
  owner: string;
  onDeleted: () => void;
}) {
  const [message, setMessage] = useState("");
  async function exportData() {
    try {
      const data = await api("/export/account");
      downloadFile(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
        "CVPilot-account.json",
      );
      setMessage("Account export prepared.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Export failed.");
    }
  }
  async function remove() {
    await api("/me", "DELETE", { confirmation: "DELETE MY ACCOUNT" });
    await db.transaction("rw", [db.syncLinks, db.syncQueue], async () => {
      await db.syncLinks.where("owner").equals(owner).delete();
      await db.syncQueue.where("owner").equals(owner).delete();
    });
    onDeleted();
  }
  return (
    <section className="panel form-stack">
      <h2>Cloud data controls</h2>
      <p>
        Export your account data or permanently delete the cloud account. Local
        copies are kept on this device.
      </p>
      <button className="secondary" onClick={() => void exportData()}>
        Export account data
      </button>
      <ConfirmDialog
        trigger="Delete cloud account"
        title="Delete your cloud account?"
        description="This permanently removes your cloud resumes, jobs, reviews and sessions. Local copies are not deleted."
        phrase="DELETE MY ACCOUNT"
        onConfirm={remove}
      />
      <p role="status">{message}</p>
    </section>
  );
}
