import { expect, test } from "bun:test";
import { layout } from "../src/ui/gantt";
import { parseRoute } from "../src/ui/route";

const job = (id: string, inizio: string, fine: string) => ({ id, inizio, fine }) as never;
const TODAY = "2026-12-17";

test("has its own address", () => {
  expect(parseRoute("#/timeline")).toEqual({ page: "timeline" });
});

test("places bars in days from the first Monday before the earliest date, both ends included", () => {
  const out = layout([job("b", "2026-12-21", "2026-12-23"), job("a", "2026-12-10", "2026-12-10")], TODAY);
  expect(out.start).toBe("2026-12-07");
  expect(out.bars.map((b) => [b.job.id, b.offset, b.length])).toEqual([["a", 3, 1], ["b", 14, 3]]);
  expect(out.today).toBe(10);
  expect(out.days).toBeGreaterThanOrEqual(17 + 14);
});

test("one date gives a one day bar; no readable date goes to the undated list", () => {
  const out = layout([job("a", "", "2026-12-20"), job("b", "2026-12-18", "presto"), job("c", "", "boh")], TODAY);
  expect(out.bars.map((b) => [b.job.id, b.length])).toEqual([["b", 1], ["a", 1]]);
  expect(out.undated.map((j) => j.id)).toEqual(["c"]);
});

test("swapped dates still show, and a mistyped year cannot stretch the chart", () => {
  const out = layout([job("a", "2027-01-05", "2027-01-01"), job("b", "2026-12-01", "2207-01-01")], TODAY);
  expect(out.bars.find((b) => b.job.id === "a")!.length).toBe(5);
  expect(out.days).toBeLessThan(1200);
});

test("months cover the whole chart", () => {
  const out = layout([job("a", "2026-12-28", "2027-01-10")], TODAY);
  expect(out.months.reduce((n, m) => n + m.days, 0)).toBe(out.days);
  expect(out.months.map((m) => m.first).slice(0, 2)).toEqual(["2026-12-07", "2027-01-01"]);
});
