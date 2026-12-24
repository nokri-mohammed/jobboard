import { expect, test } from "bun:test";
import { formatAmount, parseAmount } from "../src/amount";
import { Repo } from "../src/repo";
import { CsvStore } from "../src/storage/store";
import { buildReport, reportCsv } from "../src/ui/reports";
import { dirWith } from "./helpers";

test("reads amounts the ways they are typed in Italy", () => {
  expect(["1500", "1.500", "1.500,50", "€ 12.000", "1500.5", "0"].map(parseAmount)).toEqual([1500, 1500, 1500.5, 12000, 1500.5, 0]);
  expect(["", "circa 100", "1,2,3", "-5"].map(parseAmount)).toEqual([null, null, null, null]);
  expect(formatAmount(1500)).toBe("1.500,00 €");
});

test("the amount is saved in one form, and nonsense is refused", () => {
  const dir = dirWith({ "lavori.csv": "id;titolo\nL1;T\n" });
  const repo = new Repo(new CsvStore(dir));
  expect(repo.updateJob("L1", { importo: "€ 1.500,5" }).importo).toBe("1500,50");
  expect(() => repo.updateJob("L1", { importo: "tanto" })).toThrow("badAmount");
  expect(repo.state().jobs[0]!.importo).toBe("1500,50");
});

const statuses = ["Da preventivare", "Preventivato", "Approvato", "In corso", "Completato"].map((nome, i) => ({ id: `S${i + 1}`, nome, ordine: `${i}`, colore: "" }));
const people = [{ id: "P1", nome: "Marco", ruolo: "", attivo: "si" }, { id: "P2", nome: "Anna", ruolo: "", attivo: "si" }];
const job = (titolo: string, over = {}) => ({ id: titolo, titolo, cliente: "C", descrizione: "", stato: "S4", priorita: "Alta", importo: "", responsabile: "P1", inizio: "", fine: "", note: "", ...over });
const state = (jobs: ReturnType<typeof job>[]) => ({ jobs, people, statuses, readOnly: { lavori: false, persone: false }, errors: [] });
const column = (rows: string[][], i: number) => rows.map((r) => r[i]);

test("deadlines: open jobs late or due within 30 days, soonest first, undated ones counted", () => {
  const r = buildReport("scadenze", state([
    job("tra poco", { fine: "2027-01-10" }), job("scaduto", { fine: "2026-12-10" }), job("lontano", { fine: "2027-03-01" }),
    job("chiuso", { fine: "2026-12-01", stato: "S5" }), job("senza"),
  ]), "2026-12-17");
  expect(column(r.rows, 2)).toEqual(["scaduto", "tra poco"]);
  expect(column(r.rows, 1)).toEqual(["-7", "24"]);
  expect(r.notes.join()).toContain("1");
});

test("per person: open jobs by name, unassigned last", () => {
  const r = buildReport("persone", state([job("a"), job("b", { responsabile: "" }), job("c", { responsabile: "P2" }), job("d", { stato: "S5" })]), "2026-12-17");
  expect(column(r.rows, 0)).toEqual(["Anna", "Marco", "Nessuno"]);
});

test("quotes: to write and waiting, with the total waiting for an answer", () => {
  const r = buildReport("preventivi", state([
    job("da fare", { stato: "S1", importo: "100" }), job("inviato", { stato: "S2", importo: "1500,50" }),
    job("inviato senza", { stato: "S2" }), job("approvato", { stato: "S3", importo: "9" }),
  ]), "2026-12-17");
  expect(column(r.rows, 1)).toEqual(["da fare", "inviato", "inviato senza"]);
  expect(r.total).toContain("1.500,50 €");
  expect(r.notes.join()).toContain("1");
});

test("the Excel file keeps numbers as numbers and never runs typed formulas", () => {
  const csv = reportCsv(buildReport("preventivi", state([job("=1+1", { stato: "S2", importo: "1500,50" })]), "2026-12-17"));
  expect(csv).toContain("'=1+1");
  expect(csv).toContain('"1500,50"');
});
