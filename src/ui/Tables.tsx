import { Button, Select, Table } from "@mantine/core";
import { IconChartGantt, IconPlus } from "@tabler/icons-react";
import { showAmount } from "../amount";
import { Header } from "./Header";
import { ExportMenu } from "./ReportPage";
import { it } from "./it";
import { PriorityTag } from "./PriorityTag";
import { href, type Route } from "./route";
import type { State } from "./types";
import { formatDate, isActive, matches, openCounts } from "./view";

type Props = { state: State; search: string; onToggle: () => void };

// The whole row is clickable; the link in the first cell keeps it usable from the keyboard.
const row = (key: string, to: Route, first: string, cells: React.ReactNode[]) => (
  <Table.Tr key={key} className="row" onClick={() => (location.hash = href(to))}>
    <Table.Td>
      <a href={href(to)}>{first}</a>
    </Table.Td>
    {cells.map((cell, i) => (
      <Table.Td key={i}>{cell}</Table.Td>
    ))}
  </Table.Tr>
);

function Grid({ head, children, empty }: { head: string[]; children: React.ReactNode[]; empty: string }) {
  return (
    <div className="table-wrap">
      <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
        <Table.Thead>
          <Table.Tr>
            {head.map((h) => (
              <Table.Th key={h}>{h}</Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>{children}</Table.Tbody>
      </Table>
      {!children.length && <p className="empty">{empty}</p>}
    </div>
  );
}

type JobsProps = Props & { person: string | null; status: string | null; onStatus: (id: string | null) => void };

export function JobsPage({ state, search, person, status, onStatus, onToggle }: JobsProps) {
  const jobs = state.jobs.filter((j) => matches(j, search, person) && (!status || j.stato === status));
  const f = it.fields;
  return (
    <>
      <Header title={it.jobs} colour="#6a9bd1" state={state} onToggle={onToggle}>
        <ExportMenu />
        <Button variant="default" component="a" href={href({ page: "timeline" })} leftSection={<IconChartGantt size={18} />}>
          {it.showGantt}
        </Button>
        <Button component="a" href={href({ page: "job", id: null })} leftSection={<IconPlus size={18} />}>
          {it.newJob}
        </Button>
      </Header>
      <div className="tools">
        <Select
          aria-label={f.stato}
          placeholder={it.allStatuses}
          clearable
          data={state.statuses.map((s) => ({ value: s.id, label: s.nome }))}
          value={status}
          onChange={onStatus}
        />
      </div>
      <Grid head={[f.titolo, f.cliente, f.importo, f.stato, f.priorita, f.responsabile, f.inizio, f.fine]} empty={state.jobs.length ? it.noMatch : it.emptyJobs}>
        {jobs.map((j) =>
          row(j.id, { page: "job", id: j.id }, j.titolo, [
            j.cliente,
            showAmount(j.importo),
            state.statuses.find((s) => s.id === j.stato)?.nome ?? j.stato,
            <PriorityTag value={j.priorita} />,
            state.people.find((p) => p.id === j.responsabile)?.nome ?? it.nobody,
            formatDate(j.inizio),
            formatDate(j.fine),
          ]),
        )}
      </Grid>
    </>
  );
}

export function PeoplePage({ state, search, onToggle }: Props) {
  const counts = openCounts(state.jobs, state.statuses);
  const people = state.people.filter((p) => `${p.nome} ${p.ruolo}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <Header title={it.people} colour="#b267cf" state={state} onToggle={onToggle}>
        <Button component="a" href={href({ page: "person", id: null })} leftSection={<IconPlus size={18} />}>
          {it.newPerson}
        </Button>
      </Header>
      <Grid head={[it.fields.nome, it.fields.ruolo, it.active, it.openJobs]} empty={it.emptyPeople}>
        {people.map((p) => row(p.id, { page: "person", id: p.id }, p.nome, [p.ruolo, isActive(p) ? it.yes : it.no, counts[p.id] ?? 0]))}
      </Grid>
    </>
  );
}
