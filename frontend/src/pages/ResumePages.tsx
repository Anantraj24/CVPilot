import { CopilotPanel } from "../components/CopilotPanel";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Plus,
  Trash2,
  Upload,
  Save,
  Download,
} from "lucide-react";
import {
  emptyResume,
  newItem,
  sectionNames,
  type Resume,
  type SectionName,
} from "../../../shared/resume";
import {
  db,
  saveResume,
  deleteResume,
  storageError,
  type LocalResume,
} from "../storage/workspace";
import { useWorkspace } from "../storage/WorkspaceContext";
import { labels, exportDocx } from "../services/exportResume";

export function ResumeLibrary() {
  const { resumes } = useWorkspace();
  return (
    <div className="page-stack">
      <div className="page-heading row-heading">
        <div>
          <div className="eyebrow">LIBRARY</div>
          <h1>Resumes</h1>
          <p>Manage your locally saved resume versions.</p>
        </div>
        <Link className="primary" to="/app/new">
          <Plus size={18} /> New resume
        </Link>
      </div>
      <section className="panel">
        {resumes.length ? (
          <div className="list">
            {resumes.map((r) => (
              <Link className="list-row" key={r.id} to={"/app/resumes/" + r.id}>
                <span className="icon-box">
                  <FileText size={19} />
                </span>
                <div>
                  <strong>{r.title}</strong>
                  <small>
                    Updated {new Date(r.updatedAt).toLocaleString()}
                  </small>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty">
            <strong>Your library is empty</strong>
            <p>Import a PDF or DOCX, or create a resume from scratch.</p>
            <Link className="secondary" to="/app/import">
              <Upload size={16} /> Import file
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
export function NewResume() {
  const navigate = useNavigate();
  const { refresh } = useWorkspace();
  const [title, setTitle] = useState("Untitled resume");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const id = crypto.randomUUID();
    try {
      await saveResume(
        {
          id,
          title: title.trim() || "Untitled resume",
          content: emptyResume(),
          updatedAt: Date.now(),
        },
        true,
      );
      await refresh();
      navigate("/app/resumes/" + id);
    } catch (e) {
      setError(storageError(e));
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>Create a resume</h1>
        <p>Start with a structured, editable document.</p>
      </div>
      <form className="panel form-stack" onSubmit={submit}>
        <label>
          Resume title
          <input
            value={title}
            maxLength={150}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Create resume</button>
      </form>
    </div>
  );
}
function TextField({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <label>
      {label}
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
        />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
export function ResumeEditor() {
  const { id } = useParams();
  const { refresh } = useWorkspace();
  const [record, setRecord] = useState<LocalResume>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [exportingPdf, setExportingPdf] = useState(false);
  const [versions, setVersions] = useState<number>(0);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [history, setHistory] = useState<{ past: Resume[]; future: Resume[] }>({
    past: [],
    future: [],
  });
  useEffect(() => {
    let active = true;
    if (id)
      void db.resumes
        .get(id)
        .then((r) => {
          if (active) {
            setRecord(r);
            if (!r) setError("Resume not found on this device.");
          }
        })
        .catch((e) => setError(storageError(e)));
    return () => {
      active = false;
    };
  }, [id]);
  function update(content: Resume) {
    if (record) {
      setHistory((h) => ({
        past: [...h.past, record.content].slice(-50),
        future: [],
      }));
      setRecord({ ...record, content });
      setNotice("Unsaved changes");
    }
  }
  function undo(redo = false) {
    if (!record) return;
    const next = redo ? history.future[0] : history.past.at(-1);
    if (!next) return;
    setHistory(
      redo
        ? {
            past: [...history.past, record.content],
            future: history.future.slice(1),
          }
        : {
            past: history.past.slice(0, -1),
            future: [record.content, ...history.future],
          },
    );
    setRecord({ ...record, content: next });
    setNotice("Unsaved changes");
  }
  async function save(checkpoint = true) {
    if (!record) return;
    try {
      await saveResume(record, checkpoint);
      await refresh();
      setNotice(checkpoint ? "Version saved" : "Saved locally");
      setVersions((v) => v + 1);
    } catch (e) {
      setError(storageError(e));
    }
  }
  useEffect(() => {
    if (!record || notice !== "Unsaved changes") return;
    const timer = window.setTimeout(() => {
      void save(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [record, notice]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!record) return <p role="status">{error || "Opening resume…"}</p>;
  const r = record.content;
  function sectionUpdate(
    key: SectionName,
    index: number,
    patch: Partial<Resume[SectionName][number]>,
  ) {
    update({
      ...r,
      [key]: r[key].map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  }
  function move(key: SectionName, index: number, direction: number) {
    const items = [...r[key]];
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    update({ ...r, [key]: items.map((v, i) => ({ ...v, position: i })) });
  }
  async function remove() {
    if (
      record &&
      window.confirm("Delete this resume and its local versions?")
    ) {
      try {
        await deleteResume(record.id);
        await refresh();
        location.assign("/app/resumes");
      } catch (e) {
        setError(storageError(e));
      }
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading row-heading">
        <div>
          <div className="eyebrow">RESUME EDITOR</div>
          <h1>{record.title}</h1>
          <p role="status">{notice || "Saved locally"}</p>
        </div>
        <div className="actions">
          <button
            className="secondary"
            disabled={!history.past.length}
            onClick={() => undo()}
          >
            Undo
          </button>
          <button
            className="secondary"
            disabled={!history.future.length}
            onClick={() => undo(true)}
          >
            Redo
          </button>

          <button className="secondary" onClick={() => void save()}>
            <Save size={16} /> Save version
          </button>
          <button
            className="secondary"
            onClick={() =>
              void exportDocx(r).catch(() => setError("DOCX export failed."))
            }
          >
            <Download size={16} /> DOCX
          </button>
          <button
            className="secondary"
            disabled={exportingPdf}
            onClick={() => {
              setExportingPdf(true);
              setError("");
              void import("../services/exportPdf")
                .then((module) => module.exportPdf(r))
                .catch((e: unknown) =>
                  setError(
                    e instanceof Error ? e.message : "PDF export failed.",
                  ),
                )
                .finally(() => setExportingPdf(false));
            }}
          >
            <Download size={16} />{" "}
            {exportingPdf ? "Preparing PDF…" : "Download PDF"}
          </button>
          <button className="primary" onClick={() => window.print()}>
            Print / PDF
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="error-box">
          {error}
        </p>
      )}
      <div className="editor-tabs">
        <button onClick={() => setTab("edit")} aria-pressed={tab === "edit"}>
          Editor
        </button>
        <button
          onClick={() => setTab("preview")}
          aria-pressed={tab === "preview"}
        >
          Preview
        </button>
      </div>
      <div className={"editor-grid tab-" + tab}>
        <div className="form-stack editor-form">
          <section className="panel form-stack">
            <h2>Contact details</h2>
            <TextField
              label="Document title"
              value={record.title}
              onChange={(title) => {
                setRecord({ ...record, title });
                setNotice("Unsaved changes");
              }}
            />
            {(["name", "email", "phone", "location"] as const).map((key) => (
              <TextField
                key={key}
                label={key[0].toUpperCase() + key.slice(1)}
                value={r.basics[key]}
                onChange={(v) =>
                  update({ ...r, basics: { ...r.basics, [key]: v } })
                }
              />
            ))}
            <TextField
              label="Links (one per line)"
              multiline
              value={r.basics.links.join("\n")}
              onChange={(v) =>
                update({ ...r, basics: { ...r.basics, links: v.split("\n") } })
              }
            />
          </section>
          <CopilotPanel resume={r} onApply={update} />
          <section className="panel form-stack">
            <h2>Appearance</h2>
            <label>
              Template
              <select
                value={r.settings.template}
                onChange={(e) =>
                  update({
                    ...r,
                    settings: {
                      ...r.settings,
                      template: e.target
                        .value as Resume["settings"]["template"],
                    },
                  })
                }
              >
                <option value="classic">Classic</option>
                <option value="modern">Modern</option>
              </select>
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={r.settings.compact}
                onChange={(e) =>
                  update({
                    ...r,
                    settings: { ...r.settings, compact: e.target.checked },
                  })
                }
              />{" "}
              Compact spacing
            </label>
          </section>
          <section className="panel form-stack">
            <h2>Profile</h2>
            <TextField
              label="Summary"
              multiline
              value={r.summary}
              onChange={(summary) => update({ ...r, summary })}
            />
            <TextField
              label="Skills (comma separated)"
              multiline
              value={r.skills.join(", ")}
              onChange={(v) =>
                update({ ...r, skills: v.split(",").map((s) => s.trimStart()) })
              }
            />
          </section>
          {sectionNames.map((key) => (
            <section className="panel form-stack" key={key}>
              <h2>{labels[key]}</h2>
              {r[key].map((item, i) => (
                <div className="item-editor form-stack" key={item.id}>
                  <TextField
                    label="Title"
                    value={item.title}
                    onChange={(title) => sectionUpdate(key, i, { title })}
                  />
                  <TextField
                    label="Organization / detail"
                    value={item.subtitle}
                    onChange={(subtitle) => sectionUpdate(key, i, { subtitle })}
                  />
                  <TextField
                    label="Dates"
                    value={item.dates}
                    onChange={(dates) => sectionUpdate(key, i, { dates })}
                  />
                  <TextField
                    label="Bullets (one per line)"
                    multiline
                    value={item.bullets.join("\n")}
                    onChange={(v) =>
                      sectionUpdate(key, i, { bullets: v.split("\n") })
                    }
                  />
                  <div className="actions">
                    <button
                      className="icon-button"
                      aria-label="Move up"
                      disabled={i === 0}
                      onClick={() => move(key, i, -1)}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Move down"
                      disabled={i === r[key].length - 1}
                      onClick={() => move(key, i, 1)}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      className="text-link danger"
                      onClick={() =>
                        update({
                          ...r,
                          [key]: r[key].filter((_, j) => j !== i),
                        })
                      }
                    >
                      <Trash2 size={16} /> Remove
                    </button>
                  </div>
                </div>
              ))}
              <button
                className="secondary"
                onClick={() =>
                  update({ ...r, [key]: [...r[key], newItem(r[key].length)] })
                }
              >
                <Plus size={16} /> Add entry
              </button>
            </section>
          ))}
          <section className="panel">
            <h2>Version history</h2>
            <VersionList
              id={record.id}
              refreshKey={versions}
              onRestore={(content) => update(content)}
            />
          </section>
          <button className="secondary danger" onClick={() => void remove()}>
            <Trash2 size={16} /> Delete resume
          </button>
        </div>
        <ResumePreview resume={r} />
      </div>
    </div>
  );
}
import { ResumePreview } from "../components/ResumePreview";
import { useCallback } from "react";
function VersionList({
  id,
  refreshKey,
  onRestore,
}: {
  id: string;
  refreshKey: number;
  onRestore: (r: Resume) => void;
}) {
  const [versions, setVersions] = useState<
    { id: string; content: Resume; createdAt: number }[]
  >([]);
  const load = useCallback(
    () =>
      db.versions
        .where("resumeId")
        .equals(id)
        .reverse()
        .sortBy("createdAt")
        .then((v) => setVersions(v.reverse())),
    [id],
  );
  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  return (
    <div className="list">
      {versions.length ? (
        versions.map((v) => (
          <div className="list-row" key={v.id}>
            <span>{new Date(v.createdAt).toLocaleString()}</span>
            <button
              className="secondary"
              onClick={() => {
                if (window.confirm("Replace current edits with this version?"))
                  onRestore(v.content);
              }}
            >
              Restore
            </button>
          </div>
        ))
      ) : (
        <p>No saved checkpoints.</p>
      )}
    </div>
  );
}
