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
      worker.terminate();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    signal.addEventListener("abort", cancel, { once: true });
    const cleanup = () => {
      signal.removeEventListener("abort", cancel);
      worker.terminate();
    };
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
