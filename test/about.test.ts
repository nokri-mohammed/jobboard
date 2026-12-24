import { expect, test } from "bun:test";
import { buildInfo } from "../src/buildInfo";
import { Repo } from "../src/repo";
import { serve } from "../src/serve";
import { CsvStore } from "../src/storage/store";
import { countClicks } from "../src/ui/clicks";
import { tempDir } from "./helpers";

test("is version 0.1.0, with no build stamp when run from the sources", () => {
  expect(buildInfo()).toEqual({ version: "0.1.0", built: "", commit: "" });
});

test("the server reports it", async () => {
  const server = serve(new Repo(new CsvStore(tempDir())), 0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.port}/api/about`);
    expect(await res.json()).toEqual(buildInfo());
  } finally {
    server.stop(true);
  }
});

test("five quick clicks open it, slow ones do not", () => {
  const click = countClicks(5, 600);
  expect([0, 100, 200, 300, 400].map(click)).toEqual([false, false, false, false, true]);
  expect(click(500)).toBe(false);
  expect([2000, 3000, 4000, 5000, 6000].map(click)).not.toContain(true);
});
