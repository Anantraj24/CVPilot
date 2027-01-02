import { maxExtractedCharacters, maxPdfPages } from "./documentLimits";
import { pdfPageText } from "./pdfTextLayout";
self.onmessage = async (
  event: MessageEvent<{ extension: "pdf" | "docx"; bytes: ArrayBuffer }>,
) => {
  try {
    const { extension, bytes } = event.data;
    let text: string;
    if (extension === "docx") {
      const mammoth = await import("mammoth/mammoth.browser");
      const result = await mammoth.extractRawText({ arrayBuffer: bytes });
      text = result.value;
      if (text.length > maxExtractedCharacters) throw new Error("Text limit");
    } else {
      const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const workerUrl = (
        await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url")
      ).default;
      pdf.GlobalWorkerOptions.workerSrc = workerUrl;
      const loadingTask = pdf.getDocument({
        data: bytes,
        useSystemFonts: true,
      });
      const document = await loadingTask.promise;
      if (document.numPages > maxPdfPages) {
        await loadingTask.destroy();
        self.postMessage({ error: "Choose a PDF with at most 50 pages." });
        return;
      }
      const pages: string[] = [];
      let characters = 0;
      for (let n = 1; n <= document.numPages; n++) {
        const page = await document.getPage(n);
        const content = await page.getTextContent();
        pages.push(
          pdfPageText(
            content.items.filter((item) => "str" in item),
            page.getViewport({ scale: 1 }).width,
          ),
        );
        characters += pages[pages.length - 1].length;
        if (characters > maxExtractedCharacters) {
          await loadingTask.destroy();
          self.postMessage({
            error: "This document contains too much text to import.",
          });
          return;
        }
        self.postMessage({
          progress: Math.round((n / document.numPages) * 85) + 10,
        });
      }
      text = pages.join("\n");
      await loadingTask.destroy();
    }
    self.postMessage({ text });
  } catch {
    self.postMessage({
      error:
        "This document could not be read. Check that it is a valid, unencrypted PDF or DOCX.",
    });
  }
};
