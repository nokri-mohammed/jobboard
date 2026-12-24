import { it } from "./it";
import type { Change, State } from "./types";

export type Kind = "jobs" | "people";

async function request<T>(method: string, path: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(it.offline);
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? it.unexpected);
  return data as T;
}

export const client = {
  state: () => request<State>("GET", "/api/state"),
  history: (id: string) => request<Change[]>("GET", `/api/history/${encodeURIComponent(id)}`),
  add: (kind: Kind, fields: object) => request("POST", `/api/${kind}`, fields),
  update: (kind: Kind, id: string, fields: object) => request("PATCH", `/api/${kind}/${encodeURIComponent(id)}`, fields),
  remove: (kind: Kind, id: string) => request("DELETE", `/api/${kind}/${encodeURIComponent(id)}`),
};
