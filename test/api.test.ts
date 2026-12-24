import { expect, test } from "bun:test";
import { handle } from "../src/api";
import { Repo } from "../src/repo";
import { seed } from "../src/seed";
import { serve } from "../src/serve";
import { CsvStore } from "../src/storage/store";
import { it } from "../src/ui/it";
import { join } from "node:path";
import { tempDir } from "./helpers";

function app() {
  const dir = join(tempDir(), "data");
  seed(dir);
  const repo = new Repo(new CsvStore(dir));
  const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    handle(
      new Request("http://localhost:4317" + path, {
        method,
        headers: { host: "localhost:4317", "content-type": "application/json", ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      repo,
    );
  return { call, repo, dir };
}

test("first run creates data from the example, with the default statuses", () => {
  const { repo, dir } = app();
  expect(repo.state().statuses.map((s) => s.nome)).toEqual([
    "Da preventivare", "Preventivato", "Approvato", "In corso", "Sospeso", "Completato", "Perso",
  ]);
  expect(repo.state().jobs.length).toBeGreaterThan(2);
  expect(repo.state().errors).toEqual([]);
  repo.deleteJob("L1");
  seed(dir); // an existing data folder is left alone
  expect(repo.state().jobs.find((j) => j.id === "L1")).toBeUndefined();
});

test("serves the Italian page with its bundled script and styles, offline", async () => {
  const server = serve(app().repo, 0);
  try {
    const base = `http://127.0.0.1:${server.port}`;
    const html = await (await fetch(base)).text();
    expect(html).toContain('<html lang="it" translate="no">');
    const assets = [...html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]!);
    expect(assets.length).toBeGreaterThanOrEqual(2);
    for (const path of assets) expect((await fetch(base + path)).status).toBe(200);
    expect(html).not.toMatch(/https?:\/\//);
    const icon = /rel="icon"[^>]*href="([^"]+)"/.exec(html)![1]!;
    expect((await fetch(new URL(icon, base))).status).toBe(200);
    expect((await fetch(`${base}/api/state`)).status).toBe(200);
  } finally {
    server.stop(true);
  }
}, 30000);

test("JSON endpoints add, move and delete", async () => {
  const { call } = app();
  const added = await (await call("POST", "/api/jobs", { titolo: "Prova" })).json();
  expect((await call("PATCH", `/api/jobs/${added.id}`, { stato: "S4" })).status).toBe(200);
  const state = await (await call("GET", "/api/state")).json();
  expect(state.jobs.find((j: { id: string }) => j.id === added.id).stato).toBe("S4");
  expect((await call("DELETE", `/api/jobs/${added.id}`)).status).toBe(200);
});

test("errors come back in Italian", async () => {
  const res = await app().call("POST", "/api/jobs", { titolo: "" });
  expect(res.status).toBe(400);
  expect((await res.json()).error).toBe(it.errors.titleRequired);
});

test("refuses other hosts, other origins and non JSON writes", async () => {
  const { call } = app();
  expect((await call("GET", "/api/state", undefined, { host: "evil.example" })).status).toBe(403);
  expect((await call("POST", "/api/jobs", { titolo: "x" }, { origin: "http://evil.example" })).status).toBe(403);
  expect((await call("POST", "/api/jobs", { titolo: "x" }, { "content-type": "text/plain" })).status).toBe(415);
});
