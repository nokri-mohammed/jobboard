import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

const FORMATS = ["D/M/YYYY", "DD/MM/YYYY", "D/M/YY", "DD/MM/YY", "YYYY-MM-DD"];

/** A typed date as yyyy-mm-dd, "" when left empty, null when it is not understood. */
export function readDate(text: string): string | null {
  const value = text.trim();
  if (!value) return "";
  const slashed = /^\d{4}-/.test(value) ? value : value.replace(/[.-]/g, "/");
  const date = dayjs(slashed, FORMATS, true);
  return date.isValid() ? date.format("YYYY-MM-DD") : null;
}

/** Only these are sent when saving, so changes made elsewhere meanwhile are kept. */
export const changedFields = (opened: Record<string, string>, now: Record<string, string>) =>
  Object.fromEntries(Object.entries(now).filter(([key, value]) => value !== opened[key]));
