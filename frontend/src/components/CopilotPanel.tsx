import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { Resume } from "../../../shared/resume";
import { tidyText, type ResumeOperation } from "../../../shared/proposals";
import type { LocalAi } from "../services/localAi";
import { recordFeature } from "../services/productMetrics";
import { useWorkspace } from "../storage/WorkspaceContext";

export function CopilotPanel({
  resume,
  onApply,
}: {
  resume: Resume;
  onApply: (resume: Resume) => void;
}) {
  const { settings } = useWorkspace();
  const [open, setOpen] = useState(false),
    [supported, setSupported] = useState(false),
    [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<number>(),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(""),
    [selected, setSelected] = useState("summary"),
    [proposal, setProposal] = useState<ResumeOperation>();
  const ai = useRef<LocalAi | null>(null),
    generation = useRef(0);
  const options = [
    {
      key: "summary",
      label: "Profile summary",
      text: resume.summary,
      sectionId: "summary" as const,
    },
    ...(["experience", "projects"] as const).flatMap((sectionId) =>
      resume[sectionId].flatMap((item) =>
        item.bullets.map((text, i) => ({
          key: item.id + ":" + i,
          label: item.title + " · bullet " + (i + 1),
          text,
          sectionId,
          itemId: item.id,
          index: i,
        })),
      ),
    ),
  ];
  const target = options.find((o) => o.key === selected);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void import("../services/localAi")
      .then((m) => m.supportsLocalAi())
      .then((v) => {
        if (live) setSupported(v);
      })
      .catch(() => setSupported(false));
    return () => {
      live = false;
    };
  }, [open]);
  useEffect(
    () => () => {
      generation.current++;
      void ai.current?.dispose();
    },
    [],
  );
  async function initialize() {
    if (!consent) return;
    const token = ++generation.current;
    setProgress(0);
    setMessage("");
    try {
      const { LocalAi } = await import("../services/localAi");
      if (generation.current !== token) return;
      const engine = new LocalAi();
      ai.current = engine;
      await engine.initialize((p) => {
        if (generation.current === token) setProgress(p);
      });
      if (generation.current === token) {
        setLoaded(true);
        setProgress(undefined);
      }
    } catch {
      if (generation.current === token) {
        setProgress(undefined);
        setMessage(
          "The local model could not start. You can still use the non-AI suggestions.",
        );
      }
    }
  }
  function cancel() {
    generation.current++;
    void ai.current?.dispose();
    ai.current = null;
    setProgress(undefined);
    setLoaded(false);
    setBusy(false);
    setMessage("Local model stopped.");
  }
  async function suggest() {
    if (!target?.text.trim()) return;
    setBusy(true);
    setMessage("");
    setProposal(undefined);
    const input = {
      sectionId: target.sectionId,
      itemId: "itemId" in target ? target.itemId : undefined,
      fieldPath: "index" in target ? "bullets." + target.index : "summary",
      text: target.text,
    };
    try {
      if (loaded && ai.current) {
        setProposal(
          await (target.sectionId === "summary"
            ? ai.current.proposeSummaryRewrite(input)
            : ai.current.proposeBulletRewrite(input)),
        );
      } else {
        const cleaned = tidyText(target.text);
        if (cleaned === target.text) {
          setMessage(
            "This text is already normalized. Consider adding a verified outcome or clarifying your contribution.",
          );
        } else
          setProposal({
            operation: "replace",
            sectionId: target.sectionId,
            itemId: input.itemId,
            fieldPath: input.fieldPath,
            originalValue: target.text,
            proposedValue: cleaned,
            reason: "Remove extra spacing and bullet marks",
            evidenceIds: [input.itemId || "summary"],
            requiresFactConfirmation: true,
          });
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Suggestion failed.");
    } finally {
      setBusy(false);
    }
  }
  function apply() {
    if (!proposal) return;
    if (proposal.sectionId === "summary") {
      if (resume.summary !== proposal.originalValue) {
        setMessage("The source changed. Request a new suggestion.");
        return;
      }
      onApply({ ...resume, summary: proposal.proposedValue });
    } else {
      const key = proposal.sectionId,
        index = Number(proposal.fieldPath.split(".")[1]);
      const item = resume[key].find((i) => i.id === proposal.itemId);
      if (!item || item.bullets[index] !== proposal.originalValue) {
        setMessage("The source changed. Request a new suggestion.");
        return;
      }
      onApply({
        ...resume,
        [key]: resume[key].map((i) =>
          i.id === item.id
            ? {
                ...i,
                bullets: i.bullets.map((b, n) =>
                  n === index ? proposal.proposedValue : b,
                ),
              }
            : i,
        ),
      });
    }
    setProposal(undefined);
    setMessage("Suggestion applied. Review the edited text in the editor.");
  }
  return (
    <section className="panel form-stack">
      <button
        className="secondary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Sparkles size={17} /> {open ? "Close" : "Open"} writing copilot
      </button>
      {open && (
        <>
          <p>
            Suggestions are proposals, not verified facts. Review every change
            before applying it.
          </p>
          <label>
            Text to review
            <select
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setProposal(undefined);
              }}
            >
              {options.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="primary"
            disabled={busy || !target?.text.trim()}
            onClick={() => void suggest()}
          >
            {busy ? "Preparing…" : "Suggest an edit"}
          </button>
          {proposal && (
            <div className="item-editor form-stack">
              <strong>Before</strong>
              <p>{proposal.originalValue}</p>
              <label>
                Proposed text
                <textarea
                  value={proposal.proposedValue}
                  maxLength={3000}
                  onChange={(e) =>
                    setProposal({ ...proposal, proposedValue: e.target.value })
                  }
                />
              </label>
              <div className="actions">
                <button className="primary" onClick={apply}>
                  Accept after review
                </button>
                <button
                  className="secondary"
                  onClick={() => setProposal(undefined)}
                >
                  Reject
                </button>
              </div>
              {settings.shareUsageMetrics && (
                <div className="actions">
                  <span>Was this suggestion helpful?</span>
                  <button
                    className="secondary"
                    onClick={() => {
                      void recordFeature("suggestion_helpful");
                      setMessage("Thanks for your feedback.");
                    }}
                  >
                    Helpful
                  </button>
                  <button
                    className="secondary"
                    onClick={() => {
                      void recordFeature("suggestion_not_helpful");
                      setMessage("Thanks for your feedback.");
                    }}
                  >
                    Not helpful
                  </button>
                </div>
              )}
            </div>
          )}
          <details>
            <summary>Optional local AI</summary>
            <div className="form-stack">
              <p>
                WebGPU with shader-f16 is required. SmolLM2 downloads
                approximately 0.7 GB of weights plus runtime files from public
                model hosts. Inference stays in this browser. The model needs
                roughly 0.9 GB GPU memory; availability varies.
              </p>
              {!supported && (
                <p>
                  Required WebGPU support was not detected. Non-AI suggestions
                  remain available.
                </p>
              )}
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />{" "}
                I consent to downloading the local model.
              </label>
              <div className="actions">
                <button
                  className="secondary"
                  disabled={
                    !supported || !consent || loaded || progress !== undefined
                  }
                  onClick={() => void initialize()}
                >
                  Load model
                </button>
                {(loaded || progress !== undefined) && (
                  <button className="secondary" onClick={cancel}>
                    Stop model
                  </button>
                )}
                <button
                  className="secondary"
                  disabled={loaded || progress !== undefined}
                  onClick={() =>
                    void import("../services/localAi")
                      .then((m) => m.clearModelCache())
                      .then(() => setMessage("Model cache cleared."))
                      .catch(() => setMessage("Could not clear model cache."))
                  }
                >
                  Clear model cache
                </button>
              </div>
              {progress !== undefined && (
                <label>
                  Loading model <progress max={1} value={progress} />
                </label>
              )}
              {loaded && <p role="status">Local model ready.</p>}
            </div>
          </details>
          {message && <p role="status">{message}</p>}
        </>
      )}
    </section>
  );
}
