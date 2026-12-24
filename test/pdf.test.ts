import { expect, test } from "bun:test";
import { reportPdf } from "../src/ui/pdf";
import type { Report } from "../src/ui/reports";

const report = (rows: number): Report => ({
  title: "Preventivi aperti", columns: ["Titolo", "Importo"], amountColumn: 1,
  rows: Array.from({ length: rows }, (_, i) => [`Città (${i}) \\ prova`, "1500,50"]),
  total: "Totale: 1.500,50 €", notes: ["Il file è pronto"],
});
const text = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

test("is a PDF whose index points at every object", () => {
  const pdf = text(reportPdf(report(3), "Situazione al 17/12/2026"));
  expect(pdf.startsWith("%PDF-1.4")).toBe(true);
  expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
  const start = Number(/startxref\n(\d+)/.exec(pdf)![1]);
  expect(pdf.slice(start, start + 4)).toBe("xref");
  const offsets = [...pdf.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
  offsets.forEach((offset, i) => expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true));
});

test("writes accents, euro, brackets and formatted amounts", () => {
  const pdf = text(reportPdf(report(1), "x"));
  expect(pdf).toContain("Citt\xe0 \\(0\\) \\\\ prova");
  expect(pdf).toContain("1.500,50 \x80");
});

test("long reports go on more pages, each with the column titles and a number", () => {
  const pdf = text(reportPdf(report(80), "x"));
  const pages = Number(/\/Count (\d+)/.exec(pdf)![1]);
  expect(pages).toBeGreaterThan(1);
  expect(pdf.match(/\(Titolo\) Tj/g)!.length).toBe(pages);
  expect(pdf).toContain(`(${pages} / ${pages}) Tj`);
});

test("a very long word is broken and an empty report still works", () => {
  const long = { ...report(0), rows: [["x".repeat(600), ""]] };
  expect(text(reportPdf(long, "x")).match(/\(x+\) Tj/g)!.length).toBeGreaterThan(1);
  expect(text(reportPdf(report(0), "x"))).toContain("%%EOF");
});
