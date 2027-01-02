import { useRef, useState, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import { FileUp, ShieldCheck } from "lucide-react";
import { ImportSectionReview } from "../components/ImportSectionReview";
import type { Resume } from "../../../shared/resume";
import { importResume } from "../services/importResume";
import { recordFeature } from "../services/productMetrics";
import { saveResume, storageError } from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";
export function ImportPage() {
  const [file, setFile] = useState<File>();
  const [resume, setResume] = useState<Resume>();
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number>();
  const [drag, setDrag] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const navigate = useNavigate();
  const { refresh } = useWorkspace();
  async function select(next?: File) {
    if (!next) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setFile(next);
    setResume(undefined);
    setError("");
    setProgress(0);
    try {
      const result = await importResume(next, current.signal, setProgress);
      if (!current.signal.aborted) {
        setResume(result.resume);
        setSource(result.text);
      }
    } catch (e) {
      if (!current.signal.aborted)
        setError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      if (!current.signal.aborted) setProgress(undefined);
    }
  }
  async function confirm() {
    if (!resume) return;
    const id = crypto.randomUUID();
    try {
      await saveResume(
        {
          id,
          title: file?.name.replace(/\.(pdf|docx)$/i, "") || "Imported resume",
          content: resume,
          updatedAt: Date.now(),
        },
        true,
      );
      void recordFeature("resume_imported");
      await refresh();
      navigate("/app/resumes/" + id);
    } catch (e) {
      setError(storageError(e));
    }
  }
  function drop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    void select(e.dataTransfer.files[0]);
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div className="eyebrow">LOCAL IMPORT</div>
        <h1>Import a resume</h1>
        <p>
          Choose a digital PDF or DOCX. The file is processed on this device.
        </p>
      </div>
      <div
        className={"dropzone " + (drag ? "dragging" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={drop}
      >
        <FileUp size={30} />
        <strong>Drop a resume here</strong>
        <span>PDF or DOCX, up to 10 MB</span>
        <label className="primary file-picker">
          Choose file
          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => {
              void select(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {progress !== undefined && (
        <div role="status" className="panel">
          <label>
            Reading document <progress value={progress} max={100} />
          </label>
          <button
            className="secondary"
            onClick={() => {
              controller.current?.abort();
              setProgress(undefined);
            }}
          >
            Cancel
          </button>
        </div>
      )}
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      {resume && (
        <section className="panel form-stack">
          <h2>Review extracted details</h2>
          <p>
            Parsing is approximate. Correct the fields below, then use the
            editor to review every section.
          </p>
          <label>
            Name
            <input
              value={resume.basics.name}
              onChange={(e) =>
                setResume({
                  ...resume,
                  basics: { ...resume.basics, name: e.target.value },
                })
              }
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={resume.basics.email}
              onChange={(e) =>
                setResume({
                  ...resume,
                  basics: { ...resume.basics, email: e.target.value },
                })
              }
            />
          </label>
          <label>
            Summary
            <textarea
              value={resume.summary}
              onChange={(e) =>
                setResume({ ...resume, summary: e.target.value })
              }
            />
          </label>
          <label>
            Skills
            <input
              value={resume.skills.join(", ")}
              onChange={(e) =>
                setResume({
                  ...resume,
                  skills: e.target.value.split(",").map((s) => s.trim()),
                })
              }
            />
          </label>
          <label>
            Location
            <input
              maxLength={150}
              value={resume.basics.location}
              onChange={(e) =>
                setResume({
                  ...resume,
                  basics: { ...resume.basics, location: e.target.value },
                })
              }
            />
          </label>
          <label>
            Contact links (one per line)
            <textarea
              value={resume.basics.links.join("\n")}
              onChange={(e) =>
                setResume({
                  ...resume,
                  basics: {
                    ...resume.basics,
                    links: e.target.value
                      .split("\n")
                      .slice(0, 8)
                      .map((link) => link.slice(0, 300)),
                  },
                })
              }
            />
          </label>
          <ImportSectionReview resume={resume} onChange={setResume} />
          <details>
            <summary>Compare extracted source text</summary>
            <pre className="source-text">{source}</pre>
          </details>
          <button className="primary" onClick={() => void confirm()}>
            Confirm and open editor
          </button>
        </section>
      )}
      <div className="privacy-note">
        <ShieldCheck size={18} /> Scanned PDFs need OCR, which is not supported.
      </div>
    </div>
  );
}
