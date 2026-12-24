// Pure helpers for what the screen shows.
import { isIsoDate } from "../dates";
import type { Job, Person, Status } from "./types";

const CLOSED = ["completato", "perso"];

export const isActive = (p: Person) => p.attivo.toLowerCase() !== "no";

export const isClosed = (job: Job, statuses: Status[]) =>
  CLOSED.includes(statuses.find((s) => s.id === job.stato)?.nome.toLowerCase() ?? "");

export const isLate = (job: Job, statuses: Status[], today: string) =>
  isIsoDate(job.fine) && job.fine < today && !isClosed(job, statuses);

export function openCounts(jobs: Job[], statuses: Status[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const job of jobs) {
    if (!isClosed(job, statuses)) counts[job.responsabile] = (counts[job.responsabile] ?? 0) + 1;
  }
  return counts;
}

/** `person`: null for everybody, "" for jobs with nobody assigned. */
export const matches = (job: Job, text: string, person: string | null) =>
  (person === null || job.responsabile === person) &&
  [job.cliente, job.titolo, job.descrizione, job.note].join(" ").toLowerCase().includes(text.trim().toLowerCase());

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return picked.map((w) => w[0]!.toUpperCase()).join("");
}

export const formatDate = (value: string) => value.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");

export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export type BoardId = "quotes" | "work";

// Matched by the default names; Approvato is the handover and sits on both boards.
const QUOTES = ["da preventivare", "preventivato", "approvato", "perso"];
const QUOTES_ONLY = ["da preventivare", "preventivato", "perso"];

/** A status nobody recognises goes to Esecuzione, so its jobs never disappear. */
export const lanesFor = (statuses: Status[], board: BoardId) =>
  statuses.filter((s) => {
    const name = s.nome.trim().toLowerCase();
    return board === "quotes" ? QUOTES.includes(name) : !QUOTES_ONLY.includes(name);
  });

export type SortBy = "file" | "priority" | "due" | "client";

export function sortJobs(jobs: Job[], by: SortBy): Job[] {
  if (by === "file") return jobs;
  const key = (j: Job) =>
    by === "priority" ? String(["Alta", "Media", "Bassa", j.priorita].indexOf(j.priorita))
    : by === "due" ? (isIsoDate(j.fine) ? j.fine : "9999")
    : j.cliente.toLowerCase();
  return [...jobs].sort((a, b) => key(a).localeCompare(key(b), "it"));
}

export const daysLeft = (end: string, from: string) =>
  isIsoDate(end) ? Math.round((Date.parse(end) - Date.parse(from)) / 86_400_000) : null;

// Stable colour per person, for avatars and sidebar squares.
const COLOURS = ["#cdd164", "#b267cf", "#6a9bd1", "#d07f6b", "#5fae8b", "#d6a047"];
export const colourOf = (id: string) => COLOURS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLOURS.length]!;
