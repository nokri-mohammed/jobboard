/** "€ 1.500,50", "1.500" or "1500.5" to a number; null when it is not an amount. */
export function parseAmount(text: string): number | null {
  const value = text.replace(/[€\s]/g, "");
  // Italian style (dots for thousands, comma for cents), or a plain number with a dot for cents.
  // Anything else, such as 1,500.50, could be misread and is refused.
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(value)) return Number(value.replaceAll(".", "").replace(",", "."));
  return /^\d+\.\d{1,2}$/.test(value) ? Number(value) : null;
}

/** As stored in the CSV: no thousands separator, comma for cents, so Excel in Italy reads a number. */
export const plainAmount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));

export const formatAmount = (n: number) =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" }).format(n).replace(/\u00a0/g, " ");

export const showAmount = (text: string) => {
  const n = parseAmount(text);
  return n === null ? text : formatAmount(n);
};
