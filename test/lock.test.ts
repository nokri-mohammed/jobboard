import { expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { acquireLock, LockedError, lockedPort } from "../src/storage/lock";
import { tempDir } from "./helpers";

test("a second running copy is refused; release frees the lock", () => {
  const dir = tempDir();
  const release = acquireLock(dir, 1111, () => true);
  expect(() => acquireLock(dir, 2222, () => true)).toThrow(LockedError);
  release();
  expect(existsSync(join(dir, ".jobboard.lock"))).toBe(false);
  acquireLock(dir, 2222, () => true)();
});

test("a lock left by a dead process or with garbage is taken over", () => {
  const dir = tempDir();
  acquireLock(dir, 1111, () => true);
  acquireLock(dir, 2222, () => false)();
  writeFileSync(join(dir, ".jobboard.lock"), "boh");
  acquireLock(dir, 3333, () => true)();
});

test("the lock remembers the port of the running copy", () => {
  const dir = tempDir();
  const release = acquireLock(dir, 1111, () => true, 4317);
  expect(lockedPort(dir)).toBe(4317);
  release();
});
