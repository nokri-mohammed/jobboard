import { REPORTS, type ReportKind } from "./reports";
import type { BoardId } from "./view";

// Pages live in the address (#/lavori/L2), so Back and reload work without a router library.
export type Route =
  | { page: "board"; board: BoardId }
  | { page: "timeline"; byPerson?: true }
  | { page: "jobs" }
  | { page: "report"; kind: ReportKind }
  | { page: "people" }
  | { page: "job"; id: string | null; status?: string }
  | { page: "person"; id: string | null };

export function parseRoute(hash: string): Route {
  const [section, id, extra] = hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  if (section === "esecuzione") return { page: "board", board: "work" };
  if (section === "timeline") return id === "persone" ? { page: "timeline", byPerson: true } : { page: "timeline" };
  if (section === "report" && REPORTS.includes(id as ReportKind)) return { page: "report", kind: id as ReportKind };
  if (section === "lavori") {
    if (!id) return { page: "jobs" };
    if (id === "nuovo") return { page: "job", id: null, ...(extra ? { status: extra } : {}) };
    return { page: "job", id };
  }
  if (section === "persone") {
    if (!id) return { page: "people" };
    return { page: "person", id: id === "nuova" ? null : id };
  }
  return { page: "board", board: "quotes" };
}

export function href(route: Route): string {
  if (route.page === "board") return route.board === "work" ? "#/esecuzione" : "#/";
  if (route.page === "timeline") return route.byPerson ? "#/timeline/persone" : "#/timeline";
  if (route.page === "report") return `#/report/${route.kind}`;
  if (route.page === "jobs") return "#/lavori";
  if (route.page === "people") return "#/persone";
  if (route.page === "person") return `#/persone/${route.id === null ? "nuova" : encodeURIComponent(route.id)}`;
  if (route.id !== null) return `#/lavori/${encodeURIComponent(route.id)}`;
  return `#/lavori/nuovo${route.status ? `/${encodeURIComponent(route.status)}` : ""}`;
}
