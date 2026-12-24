import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export class LockedError extends Error {
  constructor(public path: string) {
    super(`locked: ${path}`);
  }
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Returns the release function. A lock left by a process that no longer runs is taken over. */
export function acquireLock(dir: string, pid = process.pid, alive = isAlive, port = 0): () => void {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, ".jobboard.lock");
  const create = () => writeFileSync(path, `${pid} ${port}`, { flag: "wx" });
  try {
    create();
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    const owner = Number(readFileSync(path, "utf8").split(" ")[0]);
    if (Number.isInteger(owner) && owner > 0 && alive(owner)) throw new LockedError(path);
    rmSync(path, { force: true });
    create();
  }
  return () => rmSync(path, { force: true });
}

/** Port written by the copy that holds the lock, or 0. */
export function lockedPort(dir: string): number {
  try {
    return Number(readFileSync(join(dir, ".jobboard.lock"), "utf8").split(" ")[1]) || 0;
  } catch {
    return 0;
  }
}
