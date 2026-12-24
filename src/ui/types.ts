export type Job = {
  id: string; cliente: string; titolo: string; descrizione: string; stato: string;
  priorita: string; importo: string; responsabile: string; inizio: string; fine: string; note: string;
};
export type Person = { id: string; nome: string; ruolo: string; attivo: string };
export type Status = { id: string; nome: string; ordine: string; colore: string };
export type Change = { quando: string; lavoro: string; campo: string; prima: string; dopo: string };
export type State = {
  jobs: Job[];
  people: Person[];
  statuses: Status[];
  readOnly: { lavori: boolean; persone: boolean };
  errors: string[];
};
