import { expect, test } from "bun:test";
import { createPresence } from "../src/presence";
import { Repo } from "../src/repo";
import { serve } from "../src/serve";
import { CsvStore } from "../src/storage/store";
import { tempDir } from "./helpers";

const setup = () => {
  let gone = 0;
  const presence = createPresence(() => gone++, 30);
  return { presence, gone: () => gone };
};

test("quits only after the last window has been closed for a moment", async () => {
  const { presence, gone } = setup();
  await Bun.sleep(50);
  expect(gone()).toBe(0); // nothing has connected yet
  presence.open();
  presence.open();
  presence.close();
  await Bun.sleep(50);
  expect(gone()).toBe(0);
  presence.close();
  await Bun.sleep(50);
  expect(gone()).toBe(1);
});

test("a reload does not quit", async () => {
  const { presence, gone } = setup();
  presence.open();
  presence.close();
  presence.open();
  await Bun.sleep(50);
  expect(gone()).toBe(0);
  expect(presence.seen()).toBe(true);
});

test("the server counts page connections and refuses other sites", async () => {
  const { presence, gone } = setup();
  const server = serve(new Repo(new CsvStore(tempDir())), 0, presence);
  try {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/api/presence`);
    await new Promise((done) => (ws.onopen = done));
    expect(presence.seen()).toBe(true);
    ws.close();
    await Bun.sleep(100);
    expect(gone()).toBe(1);
    const foreign = await fetch(`http://127.0.0.1:${server.port}/api/presence`, { headers: { origin: "http://evil.example" } });
    expect(foreign.status).toBe(403);
  } finally {
    server.stop(true);
  }
});
