import { parseAmount, plainAmount } from "./amount";
import { isIsoDate, toIso } from "./dates";
import { PRIORITIES, TABLES, type TableName } from "./schema";
import { StoreError, type Row, type Store, type TableData } from "./storage/store";
import { it, fill } from "./ui/it";

export class InputError extends Error {
  constructor(public code: Exclude<keyof typeof it.errors, "readOnly" | "writeFailed">) {
    super(code);
  }
}

type Input = Record<string, unknown>;

const JOB_FIELDS = TABLES.lavori.columns.filter((c) => c !== "id");
const PERSON_FIELDS = TABLES.persone.columns.filter((c) => c !== "id");

// Only known text fields are taken from the request.
function pick(input: Input, fields: readonly string[]): Row {
  const out: Row = {};
  for (const f of fields) {
    const v = input[f];
    if (typeof v === "string") out[f] = f === "note" || f === "descrizione" ? v : v.trim();
  }
  return out;
}

type Change = { lavoro: string; campo: string; prima: string; dopo: string; quando?: string };

const stamp = (d: Date) => {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
};

export class Repo {
  // History lines not yet on disk, for example while modifiche.csv is open in Excel.
  private pending: Change[] = [];

  constructor(private store: Store, private now = () => new Date()) {}

  /** Newest first. */
  history(id: string): Change[] {
    const saved = this.store.load("modifiche").rows as unknown as Change[];
    return [...saved, ...this.pending].filter((c) => c.lavoro === id).reverse();
  }

  state() {
    const jobs = this.store.load("lavori");
    const people = this.store.load("persone");
    const statuses = this.statuses();
    const known = (data: TableData, table: TableName) =>
      data.rows.map((r) => Object.fromEntries(TABLES[table].columns.map((c) => [c, r[c] ?? ""])) as Row);
    return {
      jobs: known(jobs, "lavori"),
      people: known(people, "persone"),
      statuses: known(statuses, "stati").sort((a, b) => Number(a.ordine) - Number(b.ordine)),
      readOnly: { lavori: jobs.errors.length > 0, persone: people.errors.length > 0 },
      errors: [
        ...[jobs, people, statuses, this.store.load("modifiche")].flatMap((t) =>
          t.errors.map((e) => fill(it.fileError, { file: e.file, line: e.line, problem: it.problems[e.code] })),
        ),
        ...(this.pending.length ? [it.historyPending] : []),
      ],
    };
  }

  addJob(input: Input): Row {
    const data = this.writable("lavori");
    const first = this.state().statuses[0];
    const job: Row = { stato: first?.id ?? "", priorita: "Media", ...pick(input, JOB_FIELDS) };
    this.checkJob(job, {});
    const added = this.add("lavori", data, job);
    this.record([{ lavoro: added.id!, campo: "creato", prima: "", dopo: added.titolo! }]);
    return added;
  }

  updateJob(id: string, input: Input): Row {
    const data = this.writable("lavori");
    const row = find(data, id);
    const next = { ...row, ...pick(input, JOB_FIELDS) };
    this.checkJob(next, row);
    const changes = JOB_FIELDS.filter((f) => (next[f] ?? "") !== (row[f] ?? "")).map((f) => ({
      lavoro: id,
      campo: f,
      prima: this.readable(f, row[f] ?? ""),
      dopo: this.readable(f, next[f] ?? ""),
    }));
    Object.assign(row, next);
    this.store.save("lavori", data);
    this.record(changes);
    return row;
  }

  deleteJob(id: string): void {
    const data = this.writable("lavori");
    const [gone] = data.rows.splice(data.rows.indexOf(find(data, id)), 1);
    this.store.save("lavori", data);
    this.record([{ lavoro: id, campo: "eliminato", prima: gone!.titolo ?? "", dopo: "" }]);
  }

  addPerson(input: Input): Row {
    const data = this.writable("persone");
    const person: Row = { attivo: "si", ...pick(input, PERSON_FIELDS) };
    if (!person.nome) throw new InputError("nameRequired");
    return this.add("persone", data, person);
  }

  updatePerson(id: string, input: Input): Row {
    const data = this.writable("persone");
    const row = find(data, id);
    Object.assign(row, pick(input, PERSON_FIELDS));
    if (!row.nome) throw new InputError("nameRequired");
    this.store.save("persone", data);
    return row;
  }

  deletePerson(id: string): void {
    const people = this.writable("persone");
    const index = people.rows.indexOf(find(people, id));
    // Jobs first: if that file is read-only, the person stays.
    const jobs = this.writable("lavori");
    const theirs = jobs.rows.filter((j) => j.responsabile === id);
    if (theirs.length) {
      const name = this.readable("responsabile", id);
      for (const job of theirs) job.responsabile = "";
      this.store.save("lavori", jobs);
      this.record(theirs.map((job) => ({ lavoro: job.id!, campo: "responsabile", prima: name, dopo: "" })));
    }
    people.rows.splice(index, 1);
    this.store.save("persone", people);
  }

  // Names are stored as they were, so the history still reads well after a rename or delete.
  private readable(field: string, value: string): string {
    const table = field === "stato" ? "stati" : field === "responsabile" ? "persone" : null;
    if (!table) return value;
    const rows = table === "stati" ? this.statuses().rows : this.store.load(table).rows;
    return rows.find((r) => r.id === value)?.nome ?? value;
  }

  // Runs after the job is saved, so it must never fail the request.
  private record(changes: Change[]): void {
    const quando = stamp(this.now());
    this.pending.push(...changes.map((c) => ({ ...c, quando })));
    if (!this.pending.length) return;
    try {
      const data = this.writable("modifiche");
      let last = lastNumber(data.rows.map((r) => r.id!));
      data.rows.push(...this.pending.map((c) => ({ ...c, id: `M${++last}` }) as Row));
      this.store.save("modifiche", data);
      this.pending = [];
    } catch (e) {
      if (!(e instanceof StoreError)) throw e;
    }
  }

  private statuses(): TableData {
    const data = this.store.load("stati");
    if (!data.rows.length && !data.errors.length) {
      data.rows = it.defaultStatuses.map((nome, i) => ({ id: `S${i + 1}`, nome, ordine: String(i + 1), colore: "" }));
    }
    return data;
  }

  private writable(table: TableName): TableData {
    const data = this.store.load(table);
    if (data.errors.length) throw new StoreError("readOnly", `${table}.csv`);
    return data;
  }

  private add(table: TableName, data: TableData, fields: Row): Row {
    const { prefix } = TABLES[table];
    // A deleted job keeps its history, so its id is not handed out again.
    // Nor is the id of a person removed by hand while jobs still point at it.
    const used =
      table === "lavori" ? [...this.store.load("modifiche").rows, ...this.pending].map((c) => c.lavoro!)
      : table === "persone" ? this.store.load("lavori").rows.map((j) => j.responsabile ?? "")
      : [];
    const last = lastNumber([...data.rows.map((r) => r.id!), ...used]);
    const row: Row = { ...Object.fromEntries(data.columns.map((c) => [c.key, ""])), ...fields, id: `${prefix}${last + 1}` };
    data.rows.push(row);
    this.store.save(table, data);
    return row;
  }

  // Only changed values are checked, so something typed by hand in the CSV does not block other edits.
  private checkJob(job: Row, before: Row): void {
    const changed = (f: string) => (job[f] ?? "") !== (before[f] ?? "");
    if (!job.titolo) throw new InputError("titleRequired");
    for (const f of ["inizio", "fine"]) {
      if (job[f]) job[f] = toIso(job[f]!);
      if (job[f] && changed(f) && !isIsoDate(job[f]!)) throw new InputError("badDate");
    }
    if (job.importo && changed("importo")) {
      const amount = parseAmount(job.importo);
      if (amount === null) throw new InputError("badAmount");
      job.importo = plainAmount(amount);
    }
    const { inizio, fine } = job;
    if ((changed("inizio") || changed("fine")) && inizio && fine && isIsoDate(inizio) && isIsoDate(fine) && fine < inizio) {
      throw new InputError("dateOrder");
    }
    if (changed("priorita") && !PRIORITIES.includes(job.priorita!)) throw new InputError("badPriority");
    if (changed("stato") && !this.statuses().rows.some((s) => s.id === job.stato)) throw new InputError("unknownStatus");
    if (changed("responsabile") && job.responsabile) {
      const person = this.store.load("persone").rows.find((p) => p.id === job.responsabile);
      if (!person) throw new InputError("unknownPerson");
      if (person.attivo?.toLowerCase() === "no") throw new InputError("inactivePerson");
    }
  }
}

const lastNumber = (ids: string[]) => Math.max(0, ...ids.map((id) => Number(id.match(/\d+$/)?.[0] ?? 0)));

function find(data: TableData, id: string): Row {
  const row = data.rows.find((r) => r.id === id);
  if (!row) throw new InputError("notFound");
  return row;
}
