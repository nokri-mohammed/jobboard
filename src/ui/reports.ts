// What goes into each report. The same data feeds the printable page and the Excel file.
import { formatAmount, parseAmount, plainAmount } from "../amount";
import { isIsoDate } from "../dates";
import { writeCsv } from "../storage/csv";
import { fill, it } from "./it";
import type { Job, State } from "./types";
import { daysLeft, formatDate, isClosed } from "./view";

export const REPORTS = ["scadenze", "persone", "preventivi"] as const;
export type ReportKind = (typeof REPORTS)[number];
export type Report = { title: string; columns: string[]; rows: string[][]; amountColumn?: number; total?: string; notes: string[] };

export function buildReport(kind: ReportKind, state: State, today: string): Report {
  const f = it.fields;
  const title = it.reportTitles[kind];
  const status = (j: Job) => state.statuses.find((s) => s.id === j.stato)?.nome ?? j.stato;
  const owner = (j: Job) => state.people.find((p) => p.id === j.responsabile)?.nome ?? it.nobody;
  const open = state.jobs.filter((j) => !isClosed(j, state.statuses));
  const byEnd = (a: Job, b: Job) => (a.fine || "9999").localeCompare(b.fine || "9999");

  if (kind === "scadenze") {
    const undated = open.filter((j) => !isIsoDate(j.fine)).length;
    const due = open.filter((j) => (daysLeft(j.fine, today) ?? Infinity) <= 30).sort(byEnd);
    return {
      title,
      columns: [f.fine, it.days, f.titolo, f.cliente, f.stato, f.responsabile],
      rows: due.map((j) => [formatDate(j.fine), String(daysLeft(j.fine, today)), j.titolo, j.cliente, status(j), owner(j)]),
      notes: undated ? [fill(it.noDueDate, { count: undated })] : [],
    };
  }

  if (kind === "persone") {
    const last = (j: Job) => Number(owner(j) === it.nobody);
    const sorted = [...open].sort((a, b) => last(a) - last(b) || owner(a).localeCompare(owner(b), "it") || byEnd(a, b));
    return {
      title,
      columns: [it.person, f.titolo, f.cliente, f.stato, f.inizio, f.fine],
      rows: sorted.map((j) => [owner(j), j.titolo, j.cliente, status(j), formatDate(j.inizio), formatDate(j.fine)]),
      notes: [],
    };
  }

  const name = (j: Job) => status(j).trim().toLowerCase();
  const quotes = state.jobs
    .filter((j) => ["da preventivare", "preventivato"].includes(name(j)))
    .sort((a, b) => name(a).localeCompare(name(b)) || byEnd(a, b));
  const waiting = quotes.filter((j) => name(j) === "preventivato");
  const amounts = waiting.map((j) => parseAmount(j.importo));
  const missing = amounts.filter((a) => a === null).length;
  return {
    title,
    columns: [f.stato, f.titolo, f.cliente, f.importo, f.responsabile, f.fine],
    rows: quotes.map((j) => {
      const amount = parseAmount(j.importo);
      return [status(j), j.titolo, j.cliente, amount === null ? j.importo : plainAmount(amount), owner(j), formatDate(j.fine)];
    }),
    amountColumn: 3,
    total: fill(it.waitingTotal, { amount: formatAmount(amounts.reduce<number>((sum, a) => sum + (a ?? 0), 0)) }),
    notes: missing ? [fill(it.noAmount, { count: missing })] : [],
  };
}

// Excel would run a cell that starts like a formula; plain numbers such as "-7" stay numbers.
const safe = (v: string) => (/^[=+\-@\t]/.test(v) && !/^-?\d+(,\d+)?$/.test(v) ? `'${v}` : v);

export function reportCsv(report: Report): string {
  const footer = [report.total, ...report.notes].filter((t): t is string => Boolean(t));
  return writeCsv(report.columns, [...report.rows.map((r) => r.map(safe)), ...(footer.length ? [[""], ...footer.map((t) => [t])] : [])]);
}
