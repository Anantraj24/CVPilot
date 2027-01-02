import { validateDocxArchive } from "./documentLimits";
import { normalizeResume } from "./normalizeResume";
import type { Resume } from "../../../shared/resume";

const maxBytes = 10 * 1024 * 1024;
export async function importResume(
  file: File,
  signal: AbortSignal,
  progress: (n: number) => void,
): Promise<{ resume: Resume; text: string; checksum: string }> {
  if (file.size > maxBytes)
    throw new Error("Choose a file smaller than 10 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension !== "pdf" && extension !== "docx")
    throw new Error("Choose a PDF or DOCX file.");
  const bytes = await file.arrayBuffer();
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const header = new Uint8Array(bytes.slice(0, 5));
  const valid =
    extension === "pdf"
      ? String.fromCharCode(...header.slice(0, 4)) === "%PDF"
      : header[0] === 0x50 && header[1] === 0x4b;
  if (!valid) throw new Error("The file contents do not match its extension.");
  if (extension === "docx") validateDocxArchive(bytes);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const checksum = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  progress(10);
  const worker = new Worker(new URL("./parseWorker.ts", import.meta.url), {
    type: "module",
  });
  const text = await new Promise<string>((resolve, reject) => {
    const cancel = () => {
      cleanup();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("Document import took too long. Try a smaller file."));
    }, 30000);
    const cleanup = () => {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      worker.terminate();
    };
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) {
      cancel();
      return;
    }
    worker.onmessage = (
      event: MessageEvent<{ text?: string; error?: string; progress?: number }>,
    ) => {
      if (event.data.progress) progress(event.data.progress);
      if (event.data.error) {
        cleanup();
        reject(new Error(event.data.error));
      } else if (event.data.text !== undefined) {
        cleanup();
        resolve(event.data.text);
      }
    };
    worker.onerror = () => {
      cleanup();
      reject(new Error("Could not parse this document. Try another file."));
    };
    worker.postMessage({ extension, bytes }, [bytes]);
  });
  if (!text.trim())
    throw new Error(
      "No selectable text found. Scanned PDFs are not supported.",
    );
  progress(100);
  return { resume: normalizeResume(text), text, checksum };
}
