// Builds the exe and packs what gets sent: the program and its guide, never any data.
import { $ } from "bun";
import { readFileSync, writeFileSync } from "node:fs";
import pkg from "../package.json";
import { zip } from "./zip";

if ((await $`git status --porcelain`.text()).trim()) {
  console.error("Uncommitted changes: commit first, so the release can be traced to a commit.");
  process.exit(1);
}
await $`bun run typecheck`;
await $`bun test`;
await $`bun run build`;

const out = `dist/GestioneLavori-${pkg.version}.zip`;
const names = ["GestioneLavori.exe", "LEGGIMI.txt"];
writeFileSync(out, zip(Object.fromEntries(names.map((n) => [n, readFileSync(`dist/${n}`)]))));
console.log(`Ready to send: ${out}`);
