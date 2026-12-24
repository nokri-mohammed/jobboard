import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import lavori from "../data.example/lavori.csv" with { type: "text" };
import persone from "../data.example/persone.csv" with { type: "text" };
import stati from "../data.example/stati.csv" with { type: "text" };

const headerOnly = (csv: string) => csv.slice(0, csv.indexOf("\n") + 1);

/** First run only: create the data folder. Without examples, only the statuses are filled in. */
export function seed(dir: string, examples = true): void {
  if (existsSync(dir)) return;
  mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(examples ? { lavori, persone, stati } : { lavori: headerOnly(lavori), persone: headerOnly(persone), stati })) {
    writeFileSync(join(dir, `${name}.csv`), text as unknown as string);
  }
}
