# jobboard

A very simple job and people dashboard for a small technical office: a card board with drag and
drop, and a timeline (Gantt). Data is plain CSV files in a `data` folder. The interface is in
Italian.

Built with Bun, TypeScript, React and Mantine. Run the tests with `bun test`. The Windows build is
one portable `.exe` next to a `data` folder. See `data.example/` for the file format.

## Run it

```
bun install
bun run dev    # then open http://localhost:4318
bun test
bun run typecheck
```

On first run `data/` is created from `data.example/`. `JOBBOARD_DATA` and `JOBBOARD_PORT` change the
folder and the port.

## Data files

`data/lavori.csv`, `persone.csv`, `stati.csv`: UTF-8 with BOM, `;` separator. Files with `,` are
read too. Every row needs a unique `id`. Extra columns are kept. A broken row makes that file
read-only and the page names the line.
"Esporta" builds three reports (deadlines, jobs per person, open quotes) to save as PDF or download
for Excel. `bun run build` makes `dist/GestioneLavori.exe` for Windows (an Edge app window, no console;
its first run has no example rows), with the guide for the user
(`LEGGIMI.md`, Italian). `data/versione.txt` holds the data format; a daily copy goes to
`data/backup/giornaliero/` and backups older than 30 days are deleted.
Changes to jobs made in the app are listed with date and time in `data/modifiche.csv` and on each
job page. Edits made directly in the files are not listed. Each save first copies the old file to `data/backup/`.

## Release

`bun run release` checks, builds and writes `dist/GestioneLavori-<version>.zip` (program and guide, no
data). It needs a clean git tree. Raise `version` in `package.json` for each new release.
