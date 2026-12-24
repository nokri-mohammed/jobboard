import { expect, test } from "bun:test";
import { groupByPerson } from "../src/ui/gantt";
import { href, parseRoute } from "../src/ui/route";

const person = (id: string, attivo = "si") => ({ id, nome: id, ruolo: "", attivo });
const job = (id: string, responsabile: string, fine = "2027-01-10", stato = "S4") =>
  ({ id, responsabile, inizio: "", fine, stato }) as never;
const statuses = [
  { id: "S4", nome: "In corso", ordine: "4", colore: "" },
  { id: "S6", nome: "Completato", ordine: "6", colore: "" },
];
const show = (jobs: never[], people = [person("P1"), person("P2")]) =>
  groupByPerson(jobs, people, statuses, "2026-12-17").map((g) => [g.person?.id ?? "-", g.bars.map((b) => b.job.id), g.undated]);

test("open jobs go under their person, free people still show, unassigned come last", () => {
  expect(show([job("a", ""), job("b", "P1"), job("c", "P1", "2027-01-10", "S6")])).toEqual([
    ["P1", ["b"], 0],
    ["P2", [], 0],
    ["-", ["a"], 0],
  ]);
});

test("open jobs without dates are counted, so nobody looks free by mistake", () => {
  expect(show([job("a", "P2", ""), job("b", "P2", "", "S6")])).toEqual([["P1", [], 0], ["P2", [], 1]]);
});

test("an inactive person shows only while they still have open jobs; unknown ids count as nobody", () => {
  const people = [person("P1", "no"), person("P2", "no")];
  expect(show([job("a", "P2"), job("b", "P9")], people)).toEqual([["P2", ["a"], 0], ["-", ["b"], 0]]);
});

test("has its own address", () => {
  expect(parseRoute("#/timeline/persone")).toEqual({ page: "timeline", byPerson: true });
  expect(href({ page: "timeline", byPerson: true })).toBe("#/timeline/persone");
});
