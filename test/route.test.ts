import { expect, test } from "bun:test";
import { href, parseRoute } from "../src/ui/route";
import { daysLeft, sortJobs } from "../src/ui/view";

test("reads the page from the address", () => {
  expect(parseRoute("")).toEqual({ page: "board", board: "quotes" });
  expect(parseRoute("#/lavori")).toEqual({ page: "jobs" });
  expect(parseRoute("#/lavori/L2")).toEqual({ page: "job", id: "L2" });
  expect(parseRoute("#/lavori/nuovo")).toEqual({ page: "job", id: null });
  expect(parseRoute("#/lavori/nuovo/S3")).toEqual({ page: "job", id: null, status: "S3" });
  expect(parseRoute("#/persone")).toEqual({ page: "people" });
  expect(parseRoute("#/persone/nuova")).toEqual({ page: "person", id: null });
  expect(parseRoute("#/persone/P%201")).toEqual({ page: "person", id: "P 1" });
  expect(parseRoute("#/boh")).toEqual({ page: "board", board: "quotes" });
});

test("builds addresses that read back", () => {
  expect(href({ page: "job", id: "a/b" })).toBe("#/lavori/a%2Fb");
  expect(parseRoute(href({ page: "person", id: "P1" }))).toEqual({ page: "person", id: "P1" });
});

test("sorts by priority, end date or client; missing dates last", () => {
  const jobs = [
    { id: "1", priorita: "Bassa", fine: "", cliente: "b" },
    { id: "2", priorita: "Alta", fine: "2027-02-01", cliente: "c" },
    { id: "3", priorita: "Media", fine: "2027-01-01", cliente: "a" },
  ] as never[];
  const ids = (by: "file" | "priority" | "due" | "client") => sortJobs(jobs, by).map((j: { id: string }) => j.id);
  expect(ids("file")).toEqual(["1", "2", "3"]);
  expect(ids("priority")).toEqual(["2", "3", "1"]);
  expect(ids("due")).toEqual(["3", "2", "1"]);
  expect(ids("client")).toEqual(["3", "1", "2"]);
});

test("days left until the end date", () => {
  expect(daysLeft("2026-12-29", "2026-12-17")).toBe(12);
  expect(daysLeft("2026-12-10", "2026-12-17")).toBe(-7);
  expect(daysLeft("presto", "2026-12-17")).toBeNull();
});
