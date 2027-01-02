export type PositionedText = {
  str: string;
  transform: number[];
  width: number;
  dir?: string;
  hasEOL?: boolean;
};

type Segment = { text: string; x: number; end: number; y: number };
type Row = { y: number; segments: Segment[] };

function joinSegments(segments: Segment[]) {
  let text = "";
  let end = 0;
  for (const segment of segments) {
    if (text && segment.x - end > 1 && !/\s$/.test(text)) text += " ";
    text += segment.text;
    end = segment.end;
  }
  return text.trim();
}

// Use geometry only for clear horizontal layouts. Fall back to the PDF's own
// reading order for rotated, right-to-left or ambiguous text.
export function pdfPageText(
  items: PositionedText[],
  pageWidth: number,
): string {
  const fallback = () =>
    items.map((item) => item.str + (item.hasEOL ? "\n" : " ")).join("");
  if (
    !Number.isFinite(pageWidth) ||
    pageWidth <= 0 ||
    items.some(
      (item) =>
        item.dir === "rtl" ||
        item.transform.length < 6 ||
        Math.abs(item.transform[1]) > 0.1 ||
        Math.abs(item.transform[2]) > 0.1 ||
        !Number.isFinite(item.transform[4]) ||
        !Number.isFinite(item.transform[5]) ||
        !Number.isFinite(item.width) ||
        item.width < 0,
    )
  )
    return fallback();
  const segments = items
    .filter((item) => item.str.trim())
    .map((item) => ({
      text: item.str,
      x: item.transform[4],
      end: item.transform[4] + item.width,
      y: item.transform[5],
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: Row[] = [];
  for (const segment of segments) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.y - segment.y) <= 2.5)
      last.segments.push(segment);
    else rows.push({ y: segment.y, segments: [segment] });
  }
  for (const row of rows) row.segments.sort((a, b) => a.x - b.x);
  // Require at least three rows with a substantial common gutter.
  let split = 0,
    best = 0;
  for (
    let point = pageWidth * 0.3;
    point <= pageWidth * 0.7;
    point += pageWidth * 0.025
  ) {
    const count = rows.filter(({ segments: line }) =>
      line.some(
        (segment, i) =>
          i > 0 && line[i - 1].end <= point - 15 && segment.x >= point + 15,
      ),
    ).length;
    if (count > best) {
      best = count;
      split = point;
    }
  }
  const renderRows = (lines: Segment[][]) =>
    lines.map(joinSegments).filter(Boolean).join("\n");
  if (best < 3) return renderRows(rows.map((row) => row.segments));
  const paired = rows.map(({ segments: line }) =>
    line.some(
      (segment, i) =>
        i > 0 && line[i - 1].end <= split - 15 && segment.x >= split + 15,
    ),
  );
  const first = paired.indexOf(true),
    last = paired.lastIndexOf(true);
  // A full-width row inside the columns makes the layout ambiguous.
  if (
    rows
      .slice(first, last + 1)
      .some(({ segments: line }) =>
        line.some((segment) => segment.x < split && segment.end > split),
      )
  )
    return fallback();
  const middle = rows.slice(first, last + 1);
  return [
    renderRows(rows.slice(0, first).map((row) => row.segments)),
    renderRows(
      middle.map((row) => row.segments.filter((segment) => segment.x < split)),
    ),
    renderRows(
      middle.map((row) => row.segments.filter((segment) => segment.x >= split)),
    ),
    renderRows(rows.slice(last + 1).map((row) => row.segments)),
  ]
    .filter(Boolean)
    .join("\n");
}
