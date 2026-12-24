import { expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { zip } from "../scripts/zip";
import { tempDir } from "./helpers";

test("is a zip other programs can open, with exactly the files given", async () => {
  const dir = tempDir();
  const files = { "a.exe": new Uint8Array(5000).fill(7), "LEGGIMI.txt": new TextEncoder().encode("perché\n") };
  writeFileSync(join(dir, "out.zip"), zip(files, new Date(2026, 11, 17, 15, 30)));
  const check =
    "import sys,zipfile,json; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(json.dumps({n:list(z.read(n)) for n in z.namelist()}))";
  const out = Bun.spawnSync(["python3", "-I", "-c", check, join(dir, "out.zip")]);
  expect(out.exitCode).toBe(0);
  const read = JSON.parse(out.stdout.toString());
  expect(Object.keys(read)).toEqual(["a.exe", "LEGGIMI.txt"]);
  for (const [name, bytes] of Object.entries(files)) expect(read[name]).toEqual([...bytes]);
});
