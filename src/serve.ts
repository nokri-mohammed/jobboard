import { handle, isLocal } from "./api";
import { createPresence } from "./presence";
import type { Repo } from "./repo";
import page from "./ui/index.html";

/** Bun bundles the page (TypeScript, styles, fonts) itself; nothing is loaded from the internet. */
export const serve = (repo: Repo, port: number, presence = createPresence(() => {})) =>
  Bun.serve({
    hostname: "127.0.0.1",
    port,
    development: false,
    routes: { "/": page },
    fetch(req, server) {
      if (new URL(req.url).pathname === "/api/presence" && isLocal(req) && server.upgrade(req, { data: undefined })) return;
      return handle(req, repo);
    },
    websocket: { open: () => presence.open(), close: () => presence.close(), message() {} },
  });
