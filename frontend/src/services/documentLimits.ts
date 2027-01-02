const maxExpandedBytes = 32 * 1024 * 1024;
const maxEntryBytes = 16 * 1024 * 1024;
const maxEntries = 2048;

// Inspect the ZIP directory before passing a DOCX to the document parser.
// This is a size guard, not a substitute for terminating a slow worker.
export function validateDocxArchive(bytes: ArrayBuffer): void {
  const view = new DataView(bytes);
  const invalid = () =>
    new Error("This DOCX archive is invalid or too large to safely import.");
  let end = -1;
  for (
    let i = view.byteLength - 22;
    i >= Math.max(0, view.byteLength - 65557);
    i--
  ) {
    if (
      view.getUint32(i, true) === 0x06054b50 &&
      i + 22 + view.getUint16(i + 20, true) === view.byteLength
    ) {
      end = i;
      break;
    }
  }
  if (end < 0) throw invalid();
  const count = view.getUint16(end + 10, true);
  const size = view.getUint32(end + 12, true);
  const offset = view.getUint32(end + 16, true);
  if (
    view.getUint16(end + 4, true) ||
    view.getUint16(end + 6, true) ||
    view.getUint16(end + 8, true) !== count ||
    !count ||
    count > maxEntries ||
    offset + size !== end
  )
    throw invalid();
  let cursor = offset;
  let expanded = 0;
  let hasDocument = false;
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || view.getUint32(cursor, true) !== 0x02014b50)
      throw invalid();
    const flags = view.getUint16(cursor + 8, true);
    const length = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const next = cursor + 46 + nameLength + extraLength + commentLength;
    if (next > end || flags & 1 || length > maxEntryBytes) throw invalid();
    expanded += length;
    if (expanded > maxExpandedBytes) throw invalid();
    const name = new TextDecoder().decode(
      new Uint8Array(bytes, cursor + 46, nameLength),
    );
    if (name === "word/document.xml") hasDocument = true;
    cursor = next;
  }
  if (cursor !== end || !hasDocument) throw invalid();
}

export const maxPdfPages = 50;
export const maxExtractedCharacters = 500_000;
