import { describe, expect, it } from "vitest";
import {
  pdfPageText,
  type PositionedText,
} from "../frontend/src/services/pdfTextLayout";
const item = (
  str: string,
  x: number,
  y: number,
  width: number,
): PositionedText => ({
  str,
  transform: [10, 0, 0, 10, x, y],
  width,
  dir: "ltr",
});
describe("PDF text layout", () => {
  it("orders clear columns separately after a full-width heading", () => {
    const text = pdfPageText(
      [
        item("Candidate", 40, 780, 500),
        item("Skills", 40, 740, 80),
        item("Experience", 320, 740, 110),
        item("React", 40, 720, 80),
        item("Developer", 320, 720, 110),
        item("Python", 40, 700, 80),
        item("Built APIs", 320, 700, 110),
      ],
      600,
    );
    expect(text).toBe(
      "Candidate\nSkills\nReact\nPython\nExperience\nDeveloper\nBuilt APIs",
    );
  });
  it("keeps a single column and combines adjacent text fragments", () => {
    expect(
      pdfPageText(
        [
          item("world", 80, 700, 30),
          item("Hello", 40, 700, 30),
          item("Next", 40, 680, 30),
        ],
        600,
      ),
    ).toBe("Hello world\nNext");
  });
  it("uses original order for unsupported text direction", () => {
    expect(
      pdfPageText(
        [{ ...item("Text", 40, 700, 30), dir: "rtl", hasEOL: true }],
        600,
      ),
    ).toBe("Text\n");
  });
});
