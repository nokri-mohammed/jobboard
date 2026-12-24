import { expect, test } from "bun:test";
import { join } from "node:path";
import { seed } from "../src/seed";
import { CsvStore } from "../src/storage/store";
import { edgeArgs, findEdge } from "../src/window";
import { tempDir } from "./helpers";

test("finds Edge in the usual Windows folders", () => {
  const env = { "ProgramFiles(x86)": "C:\\x86", ProgramFiles: "C:\\pf", LOCALAPPDATA: "C:\\local" };
  expect(findEdge(env, (p) => p.startsWith("C:\\pf"))).toContain("msedge.exe");
  expect(findEdge(env, () => false)).toBeNull();
  expect(findEdge({}, () => true)).toBeNull();
});

test("opens an app window with its own profile", () => {
  const args = edgeArgs("http://localhost:1", "C:\\local\\GestioneLavori");
  expect(args).toContain("--app=http://localhost:1");
  expect(args.some((a) => a.startsWith("--user-data-dir=C:\\local\\GestioneLavori"))).toBe(true);
});

test("an empty first start has the statuses and no jobs or people", () => {
  const dir = join(tempDir(), "data");
  seed(dir, false);
  const store = new CsvStore(dir);
  expect(store.load("stati").rows.length).toBe(7);
  for (const table of ["lavori", "persone"] as const) {
    expect(store.load(table)).toMatchObject({ rows: [], errors: [] });
  }
});
