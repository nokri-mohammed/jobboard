import { closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { toIso } from "../dates";
import { DATE_COLUMNS, TABLES, type TableName } from "../schema";
import { decode, parseCsv, writeCsv } from "./csv";

export type Row = Record<string, string>;
/** `key` is the field name used by the app, `header` the text found in the file. */
export type Column = { key: string; header: string };
export type LoadError = { file: string; line: number; code: "quote" | "fields" | "header" | "missingId" | "duplicateId" };
export type TableData = { columns: Column[]; rows: Row[]; errors: LoadError[] };

export interface Store {
  load(table: TableName): TableData;
  save(table: TableName, data: TableData): void;
}

export class StoreError extends Error {
  constructor(public code: "readOnly" | "writeFailed", public file: string) {
    super(`${code}: ${file}`);
  }
}

const normalise = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

export class CsvStore implements Store {
  constructor(private dir: string) {}

  load(table: TableName): TableData {
    const file = `${table}.csv`;
    const path = join(this.dir, file);
    const spec = TABLES[table];
    const known: readonly string[] = spec.columns;
    if (!existsSync(path)) return { columns: known.map((k) => ({ key: k, header: k })), rows: [], errors: [] };

    const parsed = parseCsv(decode(readFileSync(path)));
    const used = new Set<string>();
    const columns: Column[] = parsed.header.map((header, i) => {
      const name = normalise(header);
      const key = known.includes(name) && !used.has(name) ? name : `_${i}`;
      used.add(key);
      return { key, header };
    });
    const errors: LoadError[] = parsed.errors.map((e) => ({ file, ...e }));
    if (spec.required.some((k) => !used.has(k))) {
      return { columns, rows: [], errors: [{ file, line: 1, code: "header" }] };
    }
    for (const k of known) if (!used.has(k)) columns.push({ key: k, header: k });

    const rows: Row[] = [];
    const ids = new Set<string>();
    for (const record of parsed.records) {
      const row: Row = {};
      columns.forEach((c, i) => {
        const value = record.values[i] ?? "";
        row[c.key] = DATE_COLUMNS.includes(c.key) ? toIso(value) : value;
      });
      const id = row.id!.trim();
      if (!id || ids.has(id)) {
        errors.push({ file, line: record.line, code: id ? "duplicateId" : "missingId" });
        continue;
      }
      row.id = id;
      ids.add(id);
      rows.push(row);
    }
    errors.sort((a, b) => a.line - b.line);
    return { columns, rows, errors };
  }

  /** Backup, write a temp file, rename it over the original. Never rewrites a broken file. */
  save(table: TableName, data: TableData): void {
    const file = `${table}.csv`;
    const path = join(this.dir, file);
    if (data.errors.length || this.load(table).errors.length) throw new StoreError("readOnly", file);
    const text = writeCsv(
      data.columns.map((c) => c.header),
      data.rows.map((row) => data.columns.map((c) => row[c.key] ?? "")),
    );
    const temp = `${path}.${process.pid}.tmp`;
    try {
      mkdirSync(this.dir, { recursive: true });
      if (existsSync(path)) this.backup(path, table);
      const fd = openSync(temp, "w");
      try {
        writeFileSync(fd, text);
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      renameSync(temp, path);
    } catch {
      // Typically the file is open in Excel on Windows.
      rmSync(temp, { force: true });
      throw new StoreError("writeFailed", file);
    }
  }

  private backup(path: string, table: TableName) {
    const folder = join(this.dir, "backup");
    mkdirSync(folder, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    let target = join(folder, `${table}.${stamp}.csv`);
    for (let n = 2; existsSync(target); n++) target = join(folder, `${table}.${stamp}-${n}.csv`);
    copyFileSync(path, target);
  }
}
