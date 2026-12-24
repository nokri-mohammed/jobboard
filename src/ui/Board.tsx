import { ActionIcon, Button, Menu } from "@mantine/core";
import { IconArrowsSort, IconChartGantt, IconChevronDown, IconClock, IconDots, IconFilter, IconLayoutKanban, IconNote, IconPlus } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { startDrag } from "./drag";
import { Header } from "./Header";
import { ExportMenu } from "./ReportPage";
import { fill, it } from "./it";
import { PriorityTag } from "./PriorityTag";
import { href } from "./route";
import type { Job, State, Status } from "./types";
import { colourOf, daysLeft, initials, isClosed, matches, sortJobs, today, type BoardId, type SortBy, lanesFor } from "./view";
import { PRIORITIES } from "../schema";

type Props = {
  board: BoardId;
  state: State;
  search: string;
  person: string | null;
  onToggle: () => void;
  onMove: (job: Job, change: Partial<Job>) => void;
  onShowStatus: (id: string) => void;
};

export function BoardPage({ board, state, search, person, onToggle, onMove, onShowStatus }: Props) {
  const [priority, setPriority] = useState<string | null>(null);
  const [sort, setSort] = useState<SortBy>("file");
  const known = new Set(state.statuses.map((s) => s.id));
  const own = lanesFor(state.statuses, board);
  const ids = new Set(own.map((s) => s.id));
  // Jobs with a status that does not exist are shown on Esecuzione.
  const onBoard = state.jobs.filter((j) => ids.has(j.stato) || (board === "work" && !known.has(j.stato)));
  const jobs = sortJobs(
    onBoard.filter((j) => matches(j, search, person) && (!priority || j.priorita === priority)),
    sort,
  );
  const lanes: (Status | null)[] = [...own];
  if (jobs.some((j) => !known.has(j.stato))) lanes.push(null);
  const title = it[board];
  const other: BoardId = board === "quotes" ? "work" : "quotes";
  const newJob = href({ page: "job", id: null, status: own[0]?.id });

  return (
    <>
      <Header title={title} colour={board === "quotes" ? "#cdd164" : "#5fae8b"} state={state} onToggle={onToggle}>
        <ExportMenu />
        <Button variant="default" component="a" href={href({ page: "timeline" })} leftSection={<IconChartGantt size={18} />}>
          {it.showGantt}
        </Button>
        <Button component="a" href={newJob} leftSection={<IconPlus size={18} />}>
          {it.newJob}
        </Button>
      </Header>

      <div className="tools">
        <Menu position="bottom-start" width={220}>
          <Menu.Target>
            <Button variant="default" aria-label={it.view} leftSection={<IconLayoutKanban size={18} />} rightSection={<IconChevronDown size={16} />}>
              {title}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item component="a" href={href({ page: "board", board: other })} leftSection={<IconLayoutKanban size={16} />}>
              {it[other]}
            </Menu.Item>
            <Menu.Item component="a" href={href({ page: "timeline" })} leftSection={<IconChartGantt size={16} />}>{it.gantt}</Menu.Item>
          </Menu.Dropdown>
        </Menu>
        <Menu position="bottom-start" width={220}>
          <Menu.Target>
            <Button variant="default" leftSection={<IconFilter size={18} />}>
              {priority ? `${it.filter}: ${priority}` : it.filter}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item onClick={() => setPriority(null)}>{it.allPriorities}</Menu.Item>
            {PRIORITIES.map((p) => (
              <Menu.Item key={p} onClick={() => setPriority(p)}>{p}</Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <Menu position="bottom-start" width={220}>
          <Menu.Target>
            <Button variant="default" leftSection={<IconArrowsSort size={18} />}>
              {sort === "file" ? it.sort : `${it.sort}: ${it.sortOptions[sort]}`}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {(Object.keys(it.sortOptions) as SortBy[]).map((key) => (
              <Menu.Item key={key} onClick={() => setSort(key)}>{it.sortOptions[key]}</Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        {!state.jobs.length ? <span className="hint">{it.emptyJobs}</span> : onBoard.length > 0 && !jobs.length && <span className="hint">{it.noMatch}</span>}
      </div>

      <div className="lanes">
        {lanes.map((status) => {
          const cards = jobs.filter((j) => (status ? j.stato === status.id : !known.has(j.stato)));
          const name = status?.nome ?? it.otherStatus;
          return (
            <section key={status?.id ?? "other"} className="lane" data-status={status?.id}>
              <div className="lane-head">
                <h2>{name}</h2>
                <span className="count">{cards.length}</span>
                {status && (
                  <span className="lane-actions">
                    <Menu position="bottom-end">
                      <Menu.Target>
                        <ActionIcon variant="subtle" color="dark" aria-label={fill(it.columnMenu, { name })}>
                          <IconDots size={18} />
                        </ActionIcon>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Item component="a" href={href({ page: "jobs" })} onClick={() => onShowStatus(status.id)}>
                          {it.openInTable}
                        </Menu.Item>
                      </Menu.Dropdown>
                    </Menu>
                    <ActionIcon component="a" href={href({ page: "job", id: null, status: status.id })} variant="subtle" color="dark" aria-label={fill(it.addTo, { name })}>
                      <IconPlus size={20} stroke={1.6} />
                    </ActionIcon>
                  </span>
                )}
              </div>
              {cards.map((job) => (
                <Card key={job.id} job={job} state={state} onMove={onMove} />
              ))}
              {!cards.length && <p className="empty">{it.emptyColumn}</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}

function Card({ job, state, onMove }: { job: Job; state: State; onMove: Props["onMove"] }) {
  const dragged = useRef(false);
  const owner = state.people.find((p) => p.id === job.responsabile);
  const days = isClosed(job, state.statuses) ? null : daysLeft(job.fine, today());

  return (
    <a
      className="card"
      href={href({ page: "job", id: job.id })}
      draggable={false}
      onClick={(e) => {
        if (dragged.current) e.preventDefault();
        dragged.current = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        dragged.current = false;
        if (state.readOnly.lavori) return;
        startDrag(
          e.currentTarget,
          e.nativeEvent,
          () => (dragged.current = true),
          (target) => {
            const { status, person } = target.dataset;
            if (status !== undefined && status !== job.stato) onMove(job, { stato: status });
            if (person !== undefined && person !== job.responsabile) onMove(job, { responsabile: person });
          },
        );
      }}
    >
      <span className="card-title">{job.titolo}</span>
      <PriorityTag value={job.priorita} />
      <span className="card-foot">
        <span className="avatar" title={owner?.nome ?? it.nobody} style={{ background: owner ? colourOf(owner.id) : "#c9c9c9" }}>
          {owner ? initials(owner.nome) : "?"}
        </span>
        <span className="spacer" />
        {job.cliente && <span className="chip">{job.cliente}</span>}
        {job.note && (
          <span className="stat" title={it.noteTitle}>
            <IconNote size={17} stroke={1.6} />
          </span>
        )}
        {days !== null && (
          <span className={days < 0 ? "stat late" : "stat"} title={`${it.fields.fine}: ${job.fine.split("-").reverse().join("/")}`}>
            <IconClock size={17} stroke={1.6} />
            {fill(it.daysShort, { count: days })}
          </span>
        )}
      </span>
    </a>
  );
}
