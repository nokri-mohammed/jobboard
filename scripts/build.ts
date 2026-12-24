// Builds the Windows exe, stamped with the build time and the commit it came from.
import { $ } from "bun";
import { copyFileSync } from "node:fs";

const hash = (await $`git rev-parse --short HEAD`.text()).trim();
const changed = (await $`git status --porcelain`.text()).trim() !== "";
const define = (name: string, value: string) => `--define=${name}=${JSON.stringify(value)}`;

await $`bun build --compile --minify --windows-hide-console --target=bun-windows-x64 ${define("process.env.NODE_ENV", "production")} ${define("BUILD_TIME", new Date().toISOString())} ${define("BUILD_COMMIT", changed ? `${hash}+modifiche` : hash)} ./src/server.ts --outfile dist/GestioneLavori.exe`;
copyFileSync("LEGGIMI.md", "dist/LEGGIMI.txt");
