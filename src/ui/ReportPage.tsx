import { Button, Menu } from "@mantine/core";
import { IconDownload, IconFileExport, IconFileTypePdf } from "@tabler/icons-react";
import { showAmount } from "../amount";
import { Header } from "./Header";
import { fill, it } from "./it";
import { reportPdf } from "./pdf";
import { buildReport, reportCsv, REPORTS, type Report, type ReportKind } from "./reports";
import { href } from "./route";
import type { State } from "./types";
import { formatDate, today } from "./view";

export const ExportMenu = () => (
  <Menu position="bottom-end" width={230}>
    <Menu.Target>
      <Button variant="default" leftSection={<IconFileExport size={18} />}>{it.export}</Button>
    </Menu.Target>
    <Menu.Dropdown>
      {REPORTS.map((kind) => (
        <Menu.Item key={kind} component="a" href={href({ page: "report", kind })}>{it.reportTitles[kind]}</Menu.Item>
      ))}
    </Menu.Dropdown>
  </Menu>
);

function download(report: Report, data: BlobPart, type: string, extension: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = `${report.title.toLowerCase().replaceAll(" ", "-")}-${today()}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function ReportPage({ kind, state, onToggle }: { kind: ReportKind; state: State; onToggle: () => void }) {
  const report = buildReport(kind, state, today());
  const subtitle = fill(it.reportDate, { date: formatDate(today()) });
  return (
    <div className="report">
      <Header title={report.title} colour="#d6a047" state={state} onToggle={onToggle}>
        <Button variant="default" leftSection={<IconDownload size={18} />} onClick={() => download(report, reportCsv(report), "text/csv;charset=utf-8", "csv")}>{it.excel}</Button>
        <Button leftSection={<IconFileTypePdf size={18} />} onClick={() => download(report, reportPdf(report, subtitle) as BlobPart, "application/pdf", "pdf")}>
          {it.savePdf}
        </Button>
      </Header>
      <p className="report-note">{subtitle}</p>
      {report.rows.length ? (
        <table>
          <thead>
            <tr>{report.columns.map((c) => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {report.rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, n) => <td key={n}>{n === report.amountColumn ? showAmount(cell) : cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="report-note">{it.noRows}</p>
      )}
      {report.total && <p className="report-note total">{report.total}</p>}
      {report.notes.map((n) => <p key={n} className="report-note">{n}</p>)}
    </div>
  );
}
