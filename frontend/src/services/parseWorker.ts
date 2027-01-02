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
    } else {
      const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const workerUrl = (
        await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url")
      ).default;
      pdf.GlobalWorkerOptions.workerSrc = workerUrl;
      const document = await pdf.getDocument({
        data: bytes,
        useSystemFonts: true,
      }).promise;
      const pages: string[] = [];
      for (let n = 1; n <= document.numPages; n++) {
        const page = await document.getPage(n);
        const content = await page.getTextContent();
        pages.push(
          pdfPageText(
            content.items.filter((item) => "str" in item),
            page.getViewport({ scale: 1 }).width,
          ),
        );
        self.postMessage({
          progress: Math.round((n / document.numPages) * 85) + 10,
        });
      }
      text = pages.join("\n");
      await document.destroy();
    }
    self.postMessage({ text });
  } catch {
    self.postMessage({
      error:
        "This document could not be read. Check that it is a valid, unencrypted PDF or DOCX.",
    });
  }
};
