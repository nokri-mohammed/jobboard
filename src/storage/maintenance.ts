// Data format version, daily copy and clean-up of old backups.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TABLES } from "../schema";

/** Raise this, and add an upgrade step, when a change makes old files read differently. */
export const DATA_VERSION = 1;
const KEEP_DAYS = 30;

const DATA_FILES = [...Object.keys(TABLES).map((t) => `${t}.csv`), "versione.txt"];
const BACKUP = new RegExp(`^(${Object.keys(TABLES).join("|")})\\.(\\d{4}-\\d{2}-\\d{2})T[\\d-]+Z(-\\d+)?\\.csv$`);

const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** False when the data comes from a newer app (or the file is unreadable): do not touch it. */
export function checkVersion(dir: string): boolean {
  const path = join(dir, "versione.txt");
  if (!existsSync(path)) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path, `${DATA_VERSION}\n`);
    return true;
  }
  const found = Number(readFileSync(path, "utf8").replace("\uFEFF", "").trim());
  return Number.isInteger(found) && found >= 1 && found <= DATA_VERSION;
}

export function dailyBackup(dir: string, now = new Date()): void {
  const target = join(dir, "backup", "giornaliero", day(now));
  if (existsSync(target)) return;
  mkdirSync(target, { recursive: true });
  for (const file of DATA_FILES) if (existsSync(join(dir, file))) copyFileSync(join(dir, file), join(target, file));
}

/** Deletes only files this app made, older than 30 days, and always keeps the newest of each. */
export function pruneBackups(dir: string, now = new Date()): void {
  const folder = join(dir, "backup");
  if (!existsSync(folder)) return;
  const limit = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - KEEP_DAYS));

  const newest = new Set<string>();
  for (const name of readdirSync(folder).sort().reverse()) {
    const [, table, date] = BACKUP.exec(name) ?? [];
    if (!table || !date) continue;
    if (newest.has(table) && date < limit) rmSync(join(folder, name), { force: true });
    newest.add(table);
  }

  const daily = join(folder, "giornaliero");
  if (!existsSync(daily)) return;
  const days = readdirSync(daily).filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n)).sort();
  for (const name of days.slice(0, -1).filter((n) => n < limit)) {
    for (const file of DATA_FILES) rmSync(join(daily, name, file), { force: true });
    if (!readdirSync(join(daily, name)).length) rmdirSync(join(daily, name));
  }
}
