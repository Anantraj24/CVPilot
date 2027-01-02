import { describe, expect, it } from "vitest";
import { validateDocxArchive } from "../frontend/src/services/documentLimits";

function archive(entries: { name: string; size: number; flags?: number }[]) {
  const names = entries.map((entry) => new TextEncoder().encode(entry.name));
  const directorySize = names.reduce((sum, name) => sum + 46 + name.length, 0);
  const buffer = new ArrayBuffer(directorySize + 22);
  const view = new DataView(buffer);
  let cursor = 0;
  entries.forEach((entry, index) => {
    view.setUint32(cursor, 0x02014b50, true);
    view.setUint16(cursor + 8, entry.flags ?? 0, true);
    view.setUint32(cursor + 24, entry.size, true);
    view.setUint16(cursor + 28, names[index].length, true);
    new Uint8Array(buffer, cursor + 46, names[index].length).set(names[index]);
    cursor += 46 + names[index].length;
  });
  view.setUint32(cursor, 0x06054b50, true);
  view.setUint16(cursor + 8, entries.length, true);
  view.setUint16(cursor + 10, entries.length, true);
  view.setUint32(cursor + 12, directorySize, true);
  return buffer;
}

describe("DOCX archive size guard", () => {
  it("accepts a bounded archive containing a Word document", () => {
    expect(() =>
      validateDocxArchive(archive([{ name: "word/document.xml", size: 1000 }])),
    ).not.toThrow();
  });
  it("rejects oversized entries and total expanded size", () => {
    expect(() =>
      validateDocxArchive(
        archive([{ name: "word/document.xml", size: 17 * 1024 * 1024 }]),
      ),
    ).toThrow();
    expect(() =>
      validateDocxArchive(
        archive([
          { name: "word/document.xml", size: 12 * 1024 * 1024 },
          { name: "word/media/a.png", size: 12 * 1024 * 1024 },
          { name: "word/media/b.png", size: 12 * 1024 * 1024 },
        ]),
      ),
    ).toThrow();
  });
  it("rejects encrypted, missing-document and truncated archives", () => {
    expect(() =>
      validateDocxArchive(
        archive([{ name: "word/document.xml", size: 1, flags: 1 }]),
      ),
    ).toThrow();
    expect(() =>
      validateDocxArchive(archive([{ name: "other.xml", size: 1 }])),
    ).toThrow();
    expect(() => validateDocxArchive(new ArrayBuffer(8))).toThrow();
  });
});
