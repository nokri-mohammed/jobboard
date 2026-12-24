import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { handle } from "../src/api";
import { Repo } from "../src/repo";
import { CsvStore } from "../src/storage/store";
import { dirWith } from "./helpers";

function setup(extra: Record<string, string> = {}) {
  const dir = dirWith({
    "stati.csv": "id;nome;ordine;colore\nS1;Preventivato;1;\nS2;Approvato;2;\n",
    "persone.csv": "id;nome;ruolo;attivo\nP1;Anna;;si\n",
    "lavori.csv": "id;titolo;stato;priorita;responsabile\nL1;Tetto;S1;Alta;\n",
    ...extra,
  });
  const repo = new Repo(new CsvStore(dir), () => new Date(2026, 11, 17, 15, 42, 5));
  const lines = (id = "L1") => repo.history(id).map((h) => [h.campo, h.prima, h.dopo]);
  return { dir, repo, lines };
}

test("each changed field is recorded with date, time and readable names", () => {
  const { repo, lines } = setup();
  repo.updateJob("L1", { stato: "S2", responsabile: "P1", titolo: "Tetto" });
  expect(repo.history("L1")[0]!.quando).toBe("2026-12-17 15:42:05");
  expect(lines()).toEqual([["responsabile", "", "Anna"], ["stato", "Preventivato", "Approvato"]]);
});

test("saving without changes records nothing", () => {
  const { repo, lines } = setup();
  repo.updateJob("L1", { titolo: "Tetto" });
  expect(lines()).toEqual([]);
});

test("creation, deletion and unassignment by deleting a person are recorded", () => {
  const { repo, lines } = setup();
  repo.updateJob("L1", { responsabile: "P1" });
  repo.deletePerson("P1");
  expect(lines()[0]).toEqual(["responsabile", "Anna", ""]);
  repo.deleteJob("L1");
  expect(lines()[0]).toEqual(["eliminato", "Tetto", ""]);
});

test("a new job never takes the id, and the history, of a deleted one", () => {
  const { repo, lines } = setup();
  repo.deleteJob("L1");
  const job = repo.addJob({ titolo: "Nuovo" });
  expect(job.id).toBe("L2");
  expect(lines("L2")).toEqual([["creato", "", "Nuovo"]]);
});

test("a history that cannot be written does not block the job, and is written later", () => {
  const broken = "id;quando;lavoro;campo;prima;dopo\nrotta\n";
  const { dir, repo, lines } = setup({ "modifiche.csv": broken });
  repo.updateJob("L1", { stato: "S2" });
  expect(repo.state().jobs[0]!.stato).toBe("S2");
  expect(readFileSync(join(dir, "modifiche.csv"), "utf8")).toBe(broken);
  expect(repo.state().errors.join()).toContain("cronologia");
  writeFileSync(join(dir, "modifiche.csv"), "id;quando;lavoro;campo;prima;dopo\n");
  repo.updateJob("L1", { priorita: "Bassa" });
  expect(lines().map((l) => l[0])).toEqual(["priorita", "stato"]);
  expect(repo.state().errors).toEqual([]);
});

test("the page can ask for one job's history", async () => {
  const { repo } = setup();
  repo.updateJob("L1", { stato: "S2" });
  const res = await handle(new Request("http://localhost/api/history/L1", { headers: { host: "localhost" } }), repo);
  expect((await res.json())[0]).toMatchObject({ lavoro: "L1", campo: "stato" });
});
