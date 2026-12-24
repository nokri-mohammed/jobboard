// A small PDF writer for the report tables: A4 landscape, the built-in Helvetica, no library.
import { showAmount } from "../amount";
import type { Report } from "./reports";

const PAGE = { width: 842, height: 595, margin: 36 };
const SIZE = 9;
const LINE = 12;
const PAD = 5;

// Helvetica advance widths for characters 32 to 126, in thousandths of the font size.
const WIDTHS = (
  "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 " +
  "667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 " +
  "556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584"
).split(" ").map(Number);

const width = (text: string, size: number) =>
  [...text].reduce((sum, c) => sum + (WIDTHS[c.normalize("NFD").charCodeAt(0) - 32] ?? 600), 0) * (size / 1000);

// The Windows characters PDF's WinAnsi encoding keeps outside Latin-1.
const WIN: Record<string, number> = { "€": 0x80, "…": 0x85, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "–": 0x96, "—": 0x97 };
const encode = (text: string) =>
  [...text]
    .map((c) => {
      const code = WIN[c] ?? c.charCodeAt(0);
      return code > 255 || code < 32 ? "?" : String.fromCharCode(code);
    })
    .join("")
    .replace(/[\\()]/g, "\\$&");

function wrap(text: string, max: number, size = SIZE): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word;
      if (width(joined, size) <= max) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const c of word) {
        if (line && width(line + c, size) > max) {
          lines.push(line);
          line = "";
        }
        line += c;
      }
    }
    lines.push(line);
  }
  return lines;
}

// Short columns (dates, amounts) keep their width; the long ones share what is left.
function columnWidths(table: string[][], available: number): number[] {
  const natural = table[0]!.map((_, i) => Math.max(...table.map((r) => width(r[i] ?? "", SIZE) * 1.1)) + PAD * 2);
  const fair = available / natural.length;
  const fixed = natural.reduce((sum, w) => sum + (w <= fair ? w : 0), 0);
  const wide = natural.reduce((sum, w) => sum + (w > fair ? w : 0), 0);
  if (!wide) return natural.map((w) => (w * available) / fixed);
  return natural.map((w) => (w <= fair ? w : (w * (available - fixed)) / wide));
}

export function reportPdf(report: Report, subtitle: string): Uint8Array {
  const rows = report.rows.map((r) => r.map((cell, i) => (i === report.amountColumn ? showAmount(cell) : cell)));
  const columns = columnWidths([report.columns, ...rows], PAGE.width - PAGE.margin * 2);
  const pages: string[] = [];
  let ops = "";
  let y = 0;

  const write = (text: string, x: number, at: number, size = SIZE, bold = false) => {
    ops += `BT /F${bold ? 2 : 1} ${size} Tf ${x.toFixed(1)} ${at.toFixed(1)} Td (${encode(text)}) Tj ET\n`;
  };
  const tableRow = (cells: string[], header = false) => {
    const lines = cells.map((c, i) => wrap(c, columns[i]! - PAD * 2));
    const height = Math.max(...lines.map((l) => l.length)) * LINE + 6;
    let x = PAGE.margin;
    if (header) ops += `0.93 g ${x} ${y - height} ${PAGE.width - PAGE.margin * 2} ${height} re f 0 g\n`;
    lines.forEach((cell, i) => {
      cell.forEach((line, n) => write(line, x + PAD, y - LINE - n * LINE + 1, SIZE, header));
      x += columns[i]!;
    });
    y -= height;
    ops += `0.8 G ${PAGE.margin} ${y} m ${PAGE.width - PAGE.margin} ${y} l S 0 G\n`;
  };
  const heightOf = (cells: string[]) => Math.max(...cells.map((c, i) => wrap(c, columns[i]! - PAD * 2).length)) * LINE + 6;
  const newPage = () => {
    if (ops) pages.push(ops);
    ops = "";
    y = PAGE.height - PAGE.margin;
    if (!pages.length) {
      write(report.title, PAGE.margin, y - 16, 16, true);
      write(subtitle, PAGE.margin, y - 32);
      y -= 46;
    }
    if (rows.length) tableRow(report.columns, true);
  };

  newPage();
  for (const row of rows) {
    if (y - heightOf(row) < PAGE.margin + LINE) newPage();
    tableRow(row);
  }
  for (const note of [report.total, ...report.notes]) {
    if (!note) continue;
    if (y - 20 < PAGE.margin) newPage();
    y -= 18;
    write(note, PAGE.margin, y, SIZE + 1, note === report.total);
  }
  pages.push(ops);
  return build(pages.map((page, i) => `${page}BT /F1 8 Tf ${PAGE.width - PAGE.margin - 30} 20 Td (${i + 1} / ${pages.length}) Tj ET\n`));
}

// Objects: 1 catalogue, 2 page list, 3 and 4 fonts, then a page and its content for every page.
function build(pages: string[]): Uint8Array {
  const font = (name: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`,
    font("Helvetica"),
    font("Helvetica-Bold"),
    ...pages.flatMap((content, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    ]),
  ];
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character is already a single byte.
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
