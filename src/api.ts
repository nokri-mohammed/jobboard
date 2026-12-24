import { buildInfo } from "./buildInfo";
import { InputError, type Repo } from "./repo";
import { StoreError } from "./storage/store";
import { fill, it } from "./ui/it";

const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The API has no login: refuse requests that other web pages could make from the browser. */
export function isLocal(req: Request): boolean {
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  return LOCAL.test(host) && (!origin || origin === `http://${host}`);
}

export async function handle(req: Request, repo: Repo): Promise<Response> {
  if (!isLocal(req)) return fail(403, it.unexpected);

  const { pathname } = new URL(req.url);
  const [, api, kind, id] = pathname.split("/");
  if (api !== "api") return fail(404, it.errors.notFound);
  try {
    if (req.method === "GET" && kind === "about") return Response.json(buildInfo());
    if (req.method === "GET" && kind === "state") return Response.json(repo.state());
    if (req.method === "GET" && kind === "history" && id) return Response.json(repo.history(decodeURIComponent(id)));
    if (kind !== "jobs" && kind !== "people") return fail(404, it.errors.notFound);
    const job = kind === "jobs";
    if (req.method === "DELETE" && id) {
      job ? repo.deleteJob(id) : repo.deletePerson(id);
      return Response.json({ ok: true });
    }
    if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, it.unexpected);
    const body = ((await req.json()) ?? {}) as Record<string, unknown>;
    if (req.method === "POST" && !id) return Response.json(job ? repo.addJob(body) : repo.addPerson(body));
    if (req.method === "PATCH" && id) return Response.json(job ? repo.updateJob(id, body) : repo.updatePerson(id, body));
    return fail(404, it.errors.notFound);
  } catch (e) {
    if (e instanceof InputError) return fail(e.code === "notFound" ? 404 : 400, it.errors[e.code]);
    if (e instanceof StoreError) return fail(409, fill(it.errors[e.code], { file: e.file }));
    console.error(e instanceof Error ? e.name : "error"); // never log data
    return fail(500, it.unexpected);
  }
}
