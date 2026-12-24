import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Repo } from "../src/repo";
import { CsvStore } from "../src/storage/store";
import { dirWith } from "./helpers";

function setup(extra: Record<string, string> = {}) {
  const dir = dirWith({
    "stati.csv": "id;nome;ordine;colore\nS2;In corso;2;#111111\nS1;Da preventivare;1;#222222\n",
    "persone.csv": "id;nome;ruolo;attivo\nP1;Anna;;si\nP2;Ivo;;no\n",
    "lavori.csv":
      "id;cliente;titolo;descrizione;stato;priorita;responsabile;inizio;fine;note;extra\n" +
      "L1;Rossi;Tetto;;S1;Alta;P1;;;;tieni\n",
    ...extra,
  });
  return { dir, repo: new Repo(new CsvStore(dir)) };
}
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as { code?: string }).code;
  }
};

test("statuses are sorted by ordine", () => {
  expect(setup().repo.state().statuses.map((s) => s.id)).toEqual(["S1", "S2"]);
});

test("adds a job with the next id and default status and priority", () => {
  const { repo } = setup();
  const job = repo.addJob({ titolo: "  Cancello ", cliente: "Bianchi" });
  expect(job).toMatchObject({ id: "L2", titolo: "Cancello", stato: "S1", priorita: "Media" });
  expect(repo.state().jobs.length).toBe(2);
});

test("edits, moves and assigns a job, keeping unknown columns", () => {
  const { dir, repo } = setup();
  repo.updateJob("L1", { stato: "S2" });
  repo.updateJob("L1", { responsabile: "" });
  repo.updateJob("L1", { titolo: "Tetto nuovo", inizio: "2027-01-10", fine: "2027-01-12" });
  const job = repo.state().jobs[0]!;
  expect(job).toMatchObject({ stato: "S2", responsabile: "", titolo: "Tetto nuovo", fine: "2027-01-12" });
  expect(readFileSync(join(dir, "lavori.csv"), "utf8")).toContain(";tieni;\r\n");
});

test("rejects bad input", () => {
  const { repo } = setup();
  expect(code(() => repo.addJob({ titolo: " " }))).toBe("titleRequired");
  expect(code(() => repo.updateJob("L1", { stato: "S9" }))).toBe("unknownStatus");
  expect(code(() => repo.updateJob("L1", { responsabile: "P9" }))).toBe("unknownPerson");
  expect(code(() => repo.updateJob("L1", { responsabile: "P2" }))).toBe("inactivePerson");
  expect(code(() => repo.updateJob("L1", { priorita: "Boh" }))).toBe("badPriority");
  expect(code(() => repo.updateJob("L1", { inizio: "2027-02-30" }))).toBe("badDate");
  expect(code(() => repo.updateJob("L1", { inizio: "2027-02-02", fine: "2027-02-01" }))).toBe("dateOrder");
  expect(code(() => repo.updateJob("L9", {}))).toBe("notFound");
  expect(code(() => repo.addPerson({ nome: "" }))).toBe("nameRequired");
});

test("a value typed by hand does not block editing other fields", () => {
  const { repo } = setup({
    "lavori.csv": "id;titolo;stato;priorita;inizio\nL1;T;Boh;Urgente;presto\n",
  });
  const same = { titolo: "T2", stato: "Boh", priorita: "Urgente", inizio: "presto" };
  expect(repo.updateJob("L1", same)).toMatchObject(same);
});

test("deletes a job", () => {
  const { repo } = setup();
  repo.deleteJob("L1");
  expect(repo.state().jobs).toEqual([]);
});

test("adds, edits and deletes a person, unassigning their jobs", () => {
  const { repo } = setup();
  expect(repo.addPerson({ nome: "Luca" })).toMatchObject({ id: "P3", attivo: "si" });
  repo.updatePerson("P1", { nome: "Anna B.", attivo: "no" });
  expect(repo.state().people[0]).toMatchObject({ nome: "Anna B.", attivo: "no" });
  repo.deletePerson("P1");
  expect(repo.state().people.map((p) => p.id)).toEqual(["P2", "P3"]);
  expect(repo.state().jobs[0]!.responsabile).toBe("");
});

test("a broken jobs file is read-only, and blocks deleting a person", () => {
  const { repo } = setup({ "lavori.csv": "id;titolo;responsabile\nL1;T;P1\nrotta\n" });
  expect(repo.state().jobs.length).toBe(1);
  expect(repo.state().readOnly).toEqual({ lavori: true, persone: false });
  expect(code(() => repo.addJob({ titolo: "x" }))).toBe("readOnly");
  expect(code(() => repo.deletePerson("P1"))).toBe("readOnly");
  expect(repo.state().people.length).toBe(2);
});

test("state describes errors in Italian with file and line", () => {
  const { repo } = setup({ "persone.csv": "id;nome;ruolo;attivo\nrotta\n" });
  expect(repo.state().errors[0]).toContain("persone.csv, riga 2");
});
