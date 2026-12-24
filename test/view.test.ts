import { expect, test } from "bun:test";
import { initials, isLate, matches, openCounts } from "../src/ui/view";

const statuses = [
  { id: "S4", nome: "In corso", ordine: "4", colore: "" },
  { id: "S6", nome: "Completato", ordine: "6", colore: "" },
];
const job = (over = {}) => ({
  id: "L1", cliente: "Rossi", titolo: "Tetto", descrizione: "", stato: "S4", priorita: "Alta",
  importo: "", responsabile: "P1", inizio: "", fine: "2026-12-10", note: "guaina", ...over,
});

test("a job is late when its end date has passed and it is still open", () => {
  expect(isLate(job(), statuses, "2026-12-17")).toBe(true);
  expect(isLate(job({ fine: "2026-12-17" }), statuses, "2026-12-17")).toBe(false);
  expect(isLate(job({ fine: "presto" }), statuses, "2026-12-17")).toBe(false);
  expect(isLate(job({ stato: "S6" }), statuses, "2026-12-17")).toBe(false);
});

test("open jobs are counted per person, closed ones are not", () => {
  const jobs = [job(), job({ id: "L2" }), job({ id: "L3", stato: "S6" }), job({ id: "L4", responsabile: "" })];
  expect(openCounts(jobs, statuses)).toEqual({ P1: 2, "": 1 });
});

test("search looks at client, title, description and note; person filter is exact", () => {
  expect(matches(job(), "GUAINA", null)).toBe(true);
  expect(matches(job(), "ross", "P1")).toBe(true);
  expect(matches(job(), "", "P2")).toBe(false);
  expect(matches(job({ responsabile: "" }), "", "")).toBe(true);
  expect(matches(job(), "cancello", null)).toBe(false);
});

test("initials", () => {
  expect(initials("Giulia Esempio")).toBe("GE");
  expect(initials("  marco ")).toBe("M");
  expect(initials("Anna Maria De Luca")).toBe("AL");
});
