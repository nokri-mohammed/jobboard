import { expect, test } from "bun:test";
import { it } from "../src/ui/it";
import { href, parseRoute } from "../src/ui/route";
import { lanesFor } from "../src/ui/view";

const statuses = [...it.defaultStatuses, "Collaudo"].map((nome, i) => ({ id: `S${i + 1}`, nome, ordine: String(i + 1), colore: "" }));
const names = (board: "quotes" | "work") => lanesFor(statuses, board).map((s) => s.nome);

test("quotes go up to approval, execution starts from it", () => {
  expect(names("quotes")).toEqual(["Da preventivare", "Preventivato", "Approvato", "Perso"]);
  expect(names("work")).toEqual(["Approvato", "In corso", "Sospeso", "Completato", "Collaudo"]);
});

test("names are matched without caring about case or spaces", () => {
  const odd = [{ id: "S1", nome: " preventivato ", ordine: "1", colore: "" }];
  expect(lanesFor(odd, "quotes").length).toBe(1);
  expect(lanesFor(odd, "work").length).toBe(0);
});

test("each board has its own address", () => {
  expect(parseRoute("#/")).toEqual({ page: "board", board: "quotes" });
  expect(parseRoute("#/esecuzione")).toEqual({ page: "board", board: "work" });
  expect(href({ page: "board", board: "work" })).toBe("#/esecuzione");
});
