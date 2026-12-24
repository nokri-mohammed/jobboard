import { expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CsvStore } from "../src/storage/store";
import { dirWith, tempDir } from "./helpers";

const read = (dir: string, name: string) => readFileSync(join(dir, name), "utf8");

test("save writes a clean file, leaves no temp file and backs up the old one", () => {
  const dir = dirWith({ "persone.csv": "id;nome;ruolo;attivo\nP1;A;;si\n" });
  const store = new CsvStore(dir);
  const data = store.load("persone");
  data.rows[0]!.nome = "B";
  store.save("persone", data);
  expect(read(dir, "persone.csv")).toBe("\uFEFFid;nome;ruolo;attivo\r\nP1;B;;si\r\n");
  expect(readdirSync(dir).filter((f) => f.includes(".tmp"))).toEqual([]);
  const backups = readdirSync(join(dir, "backup"));
  expect(backups.length).toBe(1);
  expect(read(join(dir, "backup"), backups[0]!)).toContain("P1;A;;si");
});

test("two saves in a row keep two backups", () => {
  const dir = dirWith({ "persone.csv": "id;nome;ruolo;attivo\nP1;A;;si\n" });
  const store = new CsvStore(dir);
  store.save("persone", store.load("persone"));
  store.save("persone", store.load("persone"));
  expect(readdirSync(join(dir, "backup")).length).toBe(2);
});

test("unknown columns and header spelling are kept", () => {
  const dir = dirWith({ "persone.csv": "ID,Nome,telefono,ruolo,attivo\nP1,A,333 1,capo,si\n" });
  const store = new CsvStore(dir);
  const data = store.load("persone");
  expect(data.rows[0]!.nome).toBe("A");
  data.rows[0]!.ruolo = "tecnico";
  store.save("persone", data);
  expect(read(dir, "persone.csv")).toBe("\uFEFFID;Nome;telefono;ruolo;attivo\r\nP1;A;333 1;tecnico;si\r\n");
});

test("accented headers and Italian dates are understood", () => {
  const dir = dirWith({ "lavori.csv": "id;titolo;priorità;inizio\nL1;T;Alta;03/02/2027\n" });
  const row = new CsvStore(dir).load("lavori").rows[0]!;
  expect(row.priorita).toBe("Alta");
  expect(row.inizio).toBe("2027-02-03");
});

test("a broken row names file and line, and the file is never overwritten", () => {
  const text = "id;nome;ruolo;attivo\nP1;A;;si\nrotta\nP1;doppio;;si\n;senza;;si\n";
  const dir = dirWith({ "persone.csv": text });
  const store = new CsvStore(dir);
  const data = store.load("persone");
  expect(data.rows.map((r) => r.nome)).toEqual(["A"]);
  expect(data.errors.map((e) => [e.file, e.line, e.code])).toEqual([
    ["persone.csv", 3, "fields"],
    ["persone.csv", 4, "duplicateId"],
    ["persone.csv", 5, "missingId"],
  ]);
  expect(() => store.save("persone", data)).toThrow();
  expect(read(dir, "persone.csv")).toBe(text);
  expect(existsSync(join(dir, "backup"))).toBe(false);
});

test("save refuses a file that was broken by hand after it was loaded", () => {
  const dir = dirWith({ "persone.csv": "id;nome;ruolo;attivo\nP1;A;;si\n" });
  const store = new CsvStore(dir);
  const data = store.load("persone");
  require("node:fs").writeFileSync(join(dir, "persone.csv"), "id;nome;ruolo;attivo\nrotta\n");
  expect(() => store.save("persone", data)).toThrow();
});

test("a header without the id column is an error", () => {
  const dir = dirWith({ "persone.csv": "codice;nome\n1;A\n" });
  expect(new CsvStore(dir).load("persone").errors[0]!.code).toBe("header");
});

test("a missing file is an empty table with the standard columns", () => {
  const data = new CsvStore(tempDir()).load("persone");
  expect(data.rows).toEqual([]);
  expect(data.columns.map((c) => c.key)).toEqual(["id", "nome", "ruolo", "attivo"]);
});
