import { expect, test } from "bun:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseAmount } from "../src/amount";
import { Repo } from "../src/repo";
import { CsvStore } from "../src/storage/store";
import { changedFields, readDate } from "../src/ui/form";
import { tempDir } from "./helpers";

test("an amount that could be read two ways is refused, never shortened", () => {
  expect(["1,500.50", "1,500", "1.50.0", "12,345", "1.5000"].map(parseAmount)).toEqual([null, null, null, null, null]);
  expect(["1500,5", "1.500", "1.234.567,89", "1500.50"].map(parseAmount)).toEqual([1500.5, 1500, 1234567.89, 1500.5]);
});

test("typed dates are understood in the usual ways", () => {
  for (const text of ["01/02/2026", "1/2/26", "1-2-2026", "1.2.26", " 2026-02-01 "]) expect(readDate(text)).toBe("2026-02-01");
  expect(readDate("")).toBe("");
});

test("a date that is not understood stays as typed, so saving refuses it", () => {
  for (const text of ["31/02/2027", "domani", "1/2/202", "1/2"]) expect(readDate(text)).toBeNull();
  const repo = new Repo(new CsvStore(tempDir()));
  const job = repo.addJob({ titolo: "Prova", fine: "2027-01-15" });
  expect(() => repo.updateJob(job.id!, { fine: "31/02/2027" })).toThrow("badDate");
  expect(repo.state().jobs[0]!.fine).toBe("2027-01-15");
});

test("a form sends only what was changed in it", () => {
  const opened = { titolo: "Prova", cliente: "A", note: "vecchia" };
  expect(changedFields(opened, { ...opened, cliente: "B" })).toEqual({ cliente: "B" });
  expect(changedFields(opened, { ...opened })).toEqual({});
});

test("one badly encoded line does not spoil the rest of the file", () => {
  const dir = tempDir();
  const store = new CsvStore(dir);
  new Repo(store).addJob({ titolo: "Città già vista" });
  const file = join(dir, "lavori.csv");
  const header = readFileSync(file, "utf8").split("\r\n")[0]!;
  const cells = header.replace("\uFEFF", "").split(";").map((h) => (h === "id" ? "L2" : h === "titolo" ? "Unit\xe0" : ""));
  writeFileSync(file, Buffer.concat([readFileSync(file), Buffer.from(`${cells.join(";")}\r\n`, "latin1")]));
  const data = store.load("lavori");
  expect(data.errors).toEqual([]);
  expect(data.rows.map((r) => r.titolo)).toEqual(["Città già vista", "Unità"]);
});

test("a person removed by hand does not pass their jobs to the next one", () => {
  const dir = tempDir();
  const repo = new Repo(new CsvStore(dir));
  const gone = repo.addPerson({ nome: "Ultimo" });
  repo.addJob({ titolo: "Suo", responsabile: gone.id });
  const file = join(dir, "persone.csv");
  writeFileSync(file, readFileSync(file, "utf8").split("\r\n").filter((l) => !l.startsWith(`${gone.id};`)).join("\r\n"));
  expect(repo.addPerson({ nome: "Nuovo" }).id).not.toBe(gone.id);
});
