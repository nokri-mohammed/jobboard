import { Button, SegmentedControl } from "@mantine/core";
import { IconLayoutKanban, IconPlus } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useEffect, useRef } from "react";
import { groupByPerson, layout } from "./gantt";
import { Header } from "./Header";
import { ExportMenu } from "./ReportPage";
import { fill, it } from "./it";
import { href } from "./route";
import type { State } from "./types";
import { colourOf, formatDate, isClosed, isLate, matches, today } from "./view";

const DAY_PX = 28;

type Props = { state: State; search: string; person: string | null; byPerson: boolean; onToggle: () => void };

export function GanttPage({ state, search, person, byPerson, onToggle }: Props) {
  const jobs = state.jobs.filter(
    (j) => matches(j, search, person) && !(byPerson && isClosed(j, state.statuses)),
  );
  const chart = layout(jobs, today());
  const scroll = useRef<HTMLDivElement>(null);
  // Open with today near the left, so past work is one scroll away.
  useEffect(() => {
    if (scroll.current) scroll.current.scrollLeft = (chart.today - 7) * DAY_PX;
  }, [chart.today, byPerson]);

  const dayList = Array.from({ length: chart.days }, (_, i) => dayjs(chart.start).add(i, "day").locale("it"));
  const width = chart.days * DAY_PX;
  // A filtered list cannot tell who is free, so empty groups are dropped while filtering.
  const groups = byPerson
    ? groupByPerson(jobs, state.people, state.statuses, today()).filter(
        (g) => (!search.trim() && person === null) || g.bars.length + g.undated > 0,
      )
    : [];
  const visible = byPerson ? groups.length > 0 : chart.bars.length > 0;

  const row = ({ job, offset, length }: (typeof chart.bars)[number]) => {
              const status = state.statuses.find((s) => s.id === job.stato);
              const owner = state.people.find((p) => p.id === job.responsabile)?.nome ?? it.nobody;
              const dates = [job.inizio, job.fine].map(formatDate).filter(Boolean).join(" - ");
              const label = `${job.titolo}, ${status?.nome ?? job.stato}, ${owner}, ${dates}`;
              return (
                <a key={job.id} className="gantt-row" href={href({ page: "job", id: job.id })} aria-label={label} title={label}>
                  <span className="gantt-name">
                    <span>{job.titolo}</span>
                    <small>{byPerson ? job.cliente : owner}</small>
                  </span>
                  <span className="gantt-track" style={{ width }}>
                    <span className="gantt-today" style={{ left: (chart.today + 0.5) * DAY_PX }} />
                    <span
                      className={isLate(job, state.statuses, today()) ? "gantt-bar late" : "gantt-bar"}
                      style={{ left: offset * DAY_PX, width: length * DAY_PX, background: status?.colore || "#8a8f98" }}
                    />
                  </span>
                </a>
              );
  };

  return (
    <>
      <Header title={it.gantt} colour="#d07f6b" state={state} onToggle={onToggle}>
        {(["quotes", "work"] as const).map((board) => (
          <Button key={board} variant="default" component="a" href={href({ page: "board", board })} leftSection={<IconLayoutKanban size={18} />}>
            {fill(it.show, { name: it[board] })}
          </Button>
        ))}
        <ExportMenu />
        <Button component="a" href={href({ page: "job", id: null })} leftSection={<IconPlus size={18} />}>
          {it.newJob}
        </Button>
      </Header>

      <div className="tools">
        <SegmentedControl
          aria-label={it.view}
          value={byPerson ? "person" : "job"}
          onChange={(v) => (location.hash = href({ page: "timeline", ...(v === "person" ? { byPerson: true } : {}) }))}
          data={[
            { value: "job", label: it.byJob },
            { value: "person", label: it.byPerson },
          ]}
        />
        {byPerson && <span className="hint">{it.openOnly}</span>}
      </div>

      {!visible && <p className="empty">{state.jobs.length ? it.noDated : it.emptyJobs}</p>}
      {visible && (
        <div className="gantt" ref={scroll}>
          <div className="gantt-grid" style={{ "--day": `${DAY_PX}px`, "--week": `${7 * DAY_PX}px` } as React.CSSProperties}>
            <div className="gantt-row gantt-head">
              <div className="gantt-name">{it.fields.titolo}</div>
              <div style={{ width }}>
                <div className="gantt-months">
                  {chart.months.map((m) => (
                    <span key={m.first} style={{ width: m.days * DAY_PX }}>
                      {m.days >= 6 && <b>{dayjs(m.first).locale("it").format("MMMM YYYY")}</b>}
                    </span>
                  ))}
                </div>
                <div className="gantt-days">
                  {dayList.map((d, i) => (
                    <span
                      key={i}
                      style={{ width: DAY_PX }}
                      className={i === chart.today ? "now" : d.day() % 6 === 0 ? "weekend" : undefined}
                      title={d.format("dddd D MMMM YYYY")}
                    >
                      <small>{d.format("dd")[0]!.toUpperCase()}</small>
                      {d.date()}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {!byPerson && chart.bars.map(row)}
            {groups.map((g) => (
              <div key={g.person?.id ?? ""} className="gantt-group">
                <div className="gantt-row gantt-person">
                  <div className="gantt-name">
                    <span>
                      <i style={{ background: g.person ? colourOf(g.person.id) : "#c9c9c9" }} />
                      {g.person?.nome ?? it.nobody}
                    </span>
                    {g.undated > 0 && <small>{fill(it.undatedCount, { count: g.undated })}</small>}
                  </div>
                  <div className="gantt-track" style={{ width }}>
                    <span className="gantt-today" style={{ left: (chart.today + 0.5) * DAY_PX }} />
                    {!g.bars.length && <em>{it.noDatedWork}</em>}
                  </div>
                </div>
                {/* Positions come from the whole chart, so all groups share the same days. */}
                {chart.bars.filter((b) => g.bars.some((own) => own.job.id === b.job.id)).map(row)}
              </div>
            ))}
          </div>
        </div>
      )}

      {visible && (
        <p className="legend">
          {state.statuses.map((s) => (
            <span key={s.id}>
              <i style={{ background: s.colore || "#8a8f98" }} />
              {s.nome}
            </span>
          ))}
          <span>
            <i className="now" />
            {fill(it.todayLegend, { date: dayjs().locale("it").format("dddd D MMMM") })}
          </span>
          <span>
            <i className="late" />
            {it.lateLegend}
          </span>
        </p>
      )}

      {chart.undated.length > 0 && (
        <section className="undated">
          <h2>{fill(it.undated, { count: chart.undated.length })}</h2>
          {chart.undated.map((j) => (
            <a key={j.id} className="chip" href={href({ page: "job", id: j.id })}>{j.titolo}</a>
          ))}
        </section>
      )}
    </>
  );
}
