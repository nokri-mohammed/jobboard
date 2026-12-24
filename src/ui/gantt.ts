// Where each job goes on the timeline, in days from the left edge.
import { isIsoDate } from "../dates";
import type { Job, Person, Status } from "./types";
import { isActive, isClosed } from "./view";

const DAY = 86_400_000;
const num = (iso: string) => Date.parse(iso) / DAY;
const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

export function layout(jobs: Job[], today: string) {
  const now = num(today);
  // A mistyped year must not make the chart years wide.
  const clamp = (d: number) => Math.min(Math.max(d, now - 366), now + 730);
  const spans: { job: Job; from: number; to: number }[] = [];
  const undated: Job[] = [];
  for (const job of jobs) {
    const dates = [job.inizio, job.fine].filter(isIsoDate).map((d) => clamp(num(d)));
    if (dates.length) spans.push({ job, from: Math.min(...dates), to: Math.max(...dates) });
    else undated.push(job);
  }
  spans.sort((a, b) => a.from - b.from || a.to - b.to);

  let first = Math.min(now, ...spans.map((s) => s.from));
  first -= (new Date(first * DAY).getUTCDay() + 6) % 7; // back to Monday
  if (now - first < 7) first -= 7;
  const last = Math.max(now + 56, ...spans.map((s) => s.to + 14));
  const days = last - first + 1;

  const months: { first: string; days: number }[] = [];
  for (let d = first; d <= last; d++) {
    const date = iso(d);
    if (!months.length || date.endsWith("-01")) months.push({ first: date, days: 0 });
    months.at(-1)!.days++;
  }

  return {
    start: iso(first),
    days,
    today: now - first,
    months,
    undated,
    bars: spans.map((s) => ({ job: s.job, offset: s.from - first, length: s.to - s.from + 1 })),
  };
}

/** Open jobs under each person. `person` is null for jobs nobody has. */
export function groupByPerson(jobs: Job[], people: Person[], statuses: Status[], today: string) {
  const open = jobs.filter((j) => !isClosed(j, statuses));
  const { bars, undated } = layout(open, today);
  const known = new Set(people.map((p) => p.id));
  const group = (person: Person | null) => {
    const theirs = (job: Job) => (person ? job.responsabile === person.id : !known.has(job.responsabile));
    return { person, bars: bars.filter((b) => theirs(b.job)), undated: undated.filter(theirs).length };
  };
  const busy = (g: ReturnType<typeof group>) => g.bars.length + g.undated > 0;
  const nobody = group(null);
  const everyone = people.map(group).filter((g) => isActive(g.person!) || busy(g));
  return busy(nobody) ? [...everyone, nobody] : everyone;
}
