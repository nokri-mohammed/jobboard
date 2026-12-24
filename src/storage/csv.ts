export type CsvRecord = { line: number; values: string[] };
export type CsvIssue = { line: number; code: "quote" | "fields" };
export type ParsedCsv = { header: string[]; records: CsvRecord[]; errors: CsvIssue[] };

const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const windows = new TextDecoder("windows-1252");

/** UTF-8, or Windows-1252 when Excel saved the file as plain "CSV". Decided line by line. */
export function decode(bytes: Uint8Array): string {
  let out = "";
  for (let start = 0; start < bytes.length; ) {
    const newline = bytes.indexOf(10, start);
    const end = newline === -1 ? bytes.length : newline + 1;
    let line = bytes.subarray(start, end);
    try {
      out += utf8.decode(line);
    } catch {
      if (start === 0 && line[0] === 0xef && line[1] === 0xbb && line[2] === 0xbf) line = line.subarray(3);
      out += windows.decode(line);
    }
    start = end;
  }
  return out.replace(/^\uFEFF/, "");
}

// Reads one record from `pos`. `end` is the position after it, or -1 on a quoting error.
function readRecord(text: string, pos: number, sep: string): { values: string[]; end: number } {
  const values: string[] = [];
  let i = pos;
  for (;;) {
    let value = "";
    if (text[i] === '"') {
      i++;
      for (;;) {
        const quote = text.indexOf('"', i);
        if (quote === -1) return { values, end: -1 };
        value += text.slice(i, quote);
        i = quote + 1;
        if (text[i] !== '"') break;
        value += '"';
        i++;
      }
      if (i < text.length && text[i] !== sep && text[i] !== "\n" && !text.startsWith("\r\n", i)) {
        return { values, end: -1 };
      }
    } else {
      const start = i;
      while (i < text.length && text[i] !== sep && text[i] !== "\n") i++;
      value = text.slice(start, i);
      if (text[i] !== sep) value = value.replace(/\r$/, "");
    }
    values.push(value);
    if (text[i] === sep) {
      i++;
      continue;
    }
    if (text[i] === "\r") i++;
    return { values, end: i < text.length ? i + 1 : i };
  }
}

export function parseCsv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split("\n", 1)[0]!;
  const sep = firstLine.split(";").length >= firstLine.split(",").length ? ";" : ",";
  const out: ParsedCsv = { header: [], records: [], errors: [] };
  let pos = 0;
  let line = 1;
  let isHeader = true;
  while (pos < text.length) {
    let { values, end } = readRecord(text, pos, sep);
    const broken = end === -1;
    if (broken) {
      // Resume at the next line, so one bad quote does not hide the rows below it.
      const next = text.indexOf("\n", pos);
      end = next === -1 ? text.length : next + 1;
      out.errors.push({ line, code: "quote" });
    }
    if (isHeader) {
      if (broken) return out;
      out.header = values;
      isHeader = false;
    } else if (!broken && values.some((v) => v !== "")) {
      if (values.length === out.header.length) out.records.push({ line, values });
      else out.errors.push({ line, code: "fields" });
    }
    line += text.slice(pos, end).split("\n").length - 1;
    pos = end;
  }
  return out;
}

export function writeCsv(header: string[], rows: string[][]): string {
  const quote = (v: string) => (/[";,\r\n]|^\s|\s$/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(quote).join(";") + "\r\n").join("");
}
