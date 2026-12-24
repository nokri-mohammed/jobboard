export const TABLES = {
  lavori: {
    prefix: "L",
    required: ["id", "titolo"],
    columns: ["id", "cliente", "titolo", "descrizione", "stato", "priorita", "importo", "responsabile", "inizio", "fine", "note"],
  },
  modifiche: { prefix: "M", required: ["id", "lavoro"], columns: ["id", "quando", "lavoro", "campo", "prima", "dopo"] },
  persone: { prefix: "P", required: ["id", "nome"], columns: ["id", "nome", "ruolo", "attivo"] },
  stati: { prefix: "S", required: ["id", "nome"], columns: ["id", "nome", "ordine", "colore"] },
} as const;

export type TableName = keyof typeof TABLES;

export const DATE_COLUMNS = ["inizio", "fine"];
export const PRIORITIES = ["Alta", "Media", "Bassa"];
