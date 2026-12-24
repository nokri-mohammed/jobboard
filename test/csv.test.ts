import { describe, expect, test } from "bun:test";
import { decode, parseCsv, writeCsv } from "../src/storage/csv";

const values = (text: string) => parseCsv(text).records.map((r) => r.values);

describe("parseCsv", () => {
  test("reads semicolon files with BOM and accents", () => {
    const out = parseCsv("\uFEFFid;nome\r\nP1;Niccolò Però\r\n");
    expect(out.header).toEqual(["id", "nome"]);
    expect(out.records).toEqual([{ line: 2, values: ["P1", "Niccolò Però"] }]);
  });

  test("reads comma files", () => {
    expect(values('id,nome\n1,"Rossi, Mario"\n')).toEqual([["1", "Rossi, Mario"]]);
  });

  test("handles quotes, separators and newlines inside fields", () => {
    const out = parseCsv('id;note\nL1;"riga 1\nriga 2; ""urgente"""\nL2;x\n');
    expect(out.records[0]!.values[1]).toBe('riga 1\nriga 2; "urgente"');
    expect(out.records[1]!.line).toBe(4);
  });

  test("keeps a quote in the middle of an unquoted field", () => {
    expect(values('id;titolo\nL1;tubo 3" zincato\n')).toEqual([["L1", 'tubo 3" zincato']]);
  });

  test("skips empty lines and lines made only of separators", () => {
    expect(values("id;nome\n\nP1;A\n;\n")).toEqual([["P1", "A"]]);
  });

  test("reports a wrong field count with its line and keeps the others", () => {
    const out = parseCsv("id;nome\nP1;A\nP2;B;C\nP3;D\n");
    expect(out.errors).toEqual([{ line: 3, code: "fields" }]);
    expect(out.records.map((r) => r.values[0])).toEqual(["P1", "P3"]);
  });

  test("an unclosed quote does not swallow the following rows", () => {
    const out = parseCsv('id;nome\nP1;"aperta\nP2;B\nP3;C\n');
    expect(out.errors).toEqual([{ line: 2, code: "quote" }]);
    expect(out.records.map((r) => r.values[0])).toEqual(["P2", "P3"]);
  });

  test("text after a closing quote is an error", () => {
    const out = parseCsv('id;nome\nP1;"a"b\nP2;B\n');
    expect(out.errors).toEqual([{ line: 2, code: "quote" }]);
    expect(out.records.map((r) => r.values[0])).toEqual(["P2"]);
  });
});

describe("writeCsv", () => {
  test("round trips awkward values, with BOM, semicolons and CRLF", () => {
    const rows = [["1", 'a;b "c"\nd, è']];
    const text = writeCsv(["id", "note"], rows);
    expect(text.startsWith("\uFEFFid;note\r\n")).toBe(true);
    expect(values(text)).toEqual(rows);
  });
});

test("decode falls back to Windows-1252 (Excel CSV save)", () => {
  expect(decode(new Uint8Array([0x50, 0x65, 0x72, 0xf2]))).toBe("Però");
  expect(decode(new TextEncoder().encode("Però"))).toBe("Però");
});
