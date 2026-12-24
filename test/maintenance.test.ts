import { expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkVersion, dailyBackup, pruneBackups } from "../src/storage/maintenance";
import { dirWith, tempDir } from "./helpers";

const NOW = new Date(2026, 11, 17, 12);

test("a folder without a version gets 1; newer or unreadable data is refused untouched", () => {
  const dir = tempDir();
  expect(checkVersion(dir)).toBe(true);
  expect(readFileSync(join(dir, "versione.txt"), "utf8").trim()).toBe("1");
  for (const text of ["2", "boh"]) {
    writeFileSync(join(dir, "versione.txt"), text);
    expect(checkVersion(dir)).toBe(false);
    expect(readFileSync(join(dir, "versione.txt"), "utf8")).toBe(text);
  }
});

test("one copy of the data per day", () => {
  const dir = dirWith({ "lavori.csv": "a", "versione.txt": "1", "altro.txt": "x" });
  dailyBackup(dir, NOW);
  writeFileSync(join(dir, "lavori.csv"), "b");
  dailyBackup(dir, NOW);
  const day = join(dir, "backup", "giornaliero", "2026-12-17");
  expect(readdirSync(day).sort()).toEqual(["lavori.csv", "versione.txt"]);
  expect(readFileSync(join(day, "lavori.csv"), "utf8")).toBe("a");
});

test("only the app's backups older than 30 days go, and the newest of each stays", () => {
  const dir = tempDir();
  const backup = join(dir, "backup");
  mkdirSync(backup);
  const names = [
    "lavori.2026-10-01T10-00-00-000Z.csv",
    "lavori.2026-11-01T10-00-00-000Z-2.csv",
    "lavori.2026-12-10T10-00-00-000Z.csv",
    "persone.2026-09-01T10-00-00-000Z.csv",
    "persone.2026-09-02T10-00-00-000Z.csv",
    "mia copia 2020.csv",
  ];
  for (const n of names) writeFileSync(join(backup, n), "x");
  for (const day of ["2026-10-01", "2026-12-16"]) {
    mkdirSync(join(backup, "giornaliero", day), { recursive: true });
    writeFileSync(join(backup, "giornaliero", day, "lavori.csv"), "x");
  }
  writeFileSync(join(dir, "lavori.csv"), "live");
  pruneBackups(dir, NOW);
  expect(readdirSync(backup).sort()).toEqual([
    "giornaliero", "lavori.2026-12-10T10-00-00-000Z.csv", "mia copia 2020.csv", "persone.2026-09-02T10-00-00-000Z.csv",
  ]);
  expect(readdirSync(join(backup, "giornaliero"))).toEqual(["2026-12-16"]);
  expect(existsSync(join(dir, "lavori.csv"))).toBe(true);
});
