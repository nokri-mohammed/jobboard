import { dirname, join, resolve } from "node:path";
import { createPresence } from "./presence";
import { Repo } from "./repo";
import { seed } from "./seed";
import { serve } from "./serve";
import { acquireLock, LockedError, lockedPort } from "./storage/lock";
import { checkVersion, dailyBackup, pruneBackups } from "./storage/maintenance";
import { CsvStore } from "./storage/store";
import { fill, it } from "./ui/it";
import { messageBox, openWindow } from "./window";

// Inside the compiled exe the sources live in a virtual folder.
const compiled = /\$bunfs|~BUN/.test(import.meta.dir);
const home = compiled ? dirname(process.execPath) : process.cwd();
const dir = resolve(process.env.JOBBOARD_DATA ?? join(home, "data"));
// The preview has its own port: on the same one, a window of the exe can reach the preview instead.
const port = Number(process.env.JOBBOARD_PORT ?? (compiled ? 4317 : 4318));
const url = `http://localhost:${port}`;

// JOBBOARD_NO_BROWSER serves without any window, for checks.
const windowed = compiled && process.platform === "win32" && !process.env.JOBBOARD_NO_BROWSER;

async function stop(message: string): Promise<never> {
  console.error(message);
  if (windowed) await messageBox(message);
  process.exit(1);
}

const answers = async (p: number) => {
  try {
    return (await fetch(`http://127.0.0.1:${p}/api/state`, { signal: AbortSignal.timeout(2000) })).ok;
  } catch {
    return false;
  }
};

async function lock(): Promise<() => void> {
  try {
    return acquireLock(dir, process.pid, undefined, port);
  } catch (e) {
    if (!(e instanceof LockedError)) throw e;
    const other = lockedPort(dir);
    if (other && (await answers(other))) {
      // Started again while running: just show the window of the running copy.
      if (windowed) {
        openWindow(`http://localhost:${other}`);
        process.exit(0);
      }
      return stop(fill(it.locked, { file: e.path }));
    }
    // After a crash the process number can belong to another program: nothing answers, so take over.
    await Bun.sleep(3000);
    if (other && !(await answers(other))) return acquireLock(dir, process.pid, () => false, port);
    return stop(fill(it.locked, { file: e.path }));
  }
}

seed(dir, !compiled);
const release = await lock();
process.on("exit", release);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => process.exit(0));

if (!checkVersion(dir)) await stop(it.newerData);

const tidy = () => {
  try {
    dailyBackup(dir);
    pruneBackups(dir);
  } catch {
    console.error(it.backupFailed);
  }
};
tidy();
setInterval(tidy, 60 * 60 * 1000);

const repo = new Repo(new CsvStore(dir));
// In the exe, closing the last window quits.
const presence = createPresence(() => windowed && process.exit(0));
try {
  serve(repo, port, presence);
} catch {
  await stop(fill(it.portBusy, { port }));
}
console.log(fill(it.started, { url }));

if (windowed) {
  openWindow(url);
  // If no window ever shows up, say so instead of running unseen.
  await Bun.sleep(60_000);
  if (!presence.seen()) {
    await messageBox(fill(it.noWindow, { url }));
    if (!presence.seen()) process.exit(0);
  }
}
