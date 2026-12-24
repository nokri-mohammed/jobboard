// Shell: sidebar, data loading and the page chosen by the address.
import { Center, Loader } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useCallback, useEffect, useState } from "react";
import { BoardPage } from "./Board";
import { client } from "./client";
import { JobPage, PersonPage } from "./EditPages";
import { GanttPage } from "./GanttPage";
import { it } from "./it";
import { ReportPage } from "./ReportPage";
import { parseRoute } from "./route";
import { Sidebar } from "./Sidebar";
import { JobsPage, PeoplePage } from "./Tables";
import type { Job, State } from "./types";

export const showError = (e: unknown) =>
  notifications.show({ color: "red", message: e instanceof Error ? e.message : it.unexpected });

export function App() {
  const [state, setState] = useState<State | null>(null);
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [search, setSearch] = useState("");
  const [person, setPerson] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const reload = useCallback(() => client.state().then(setState, showError), []);
  useEffect(() => {
    const onHash = () => setRoute(parseRoute(location.hash));
    reload();
    window.addEventListener("hashchange", onHash);
    // Picks up files edited by hand while the page was in the background.
    window.addEventListener("focus", reload);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("focus", reload);
    };
  }, [reload]);

  if (!state) {
    return (
      <Center h="100vh">
        <Loader aria-label={it.loading} />
      </Center>
    );
  }

  const selected = person && !state.people.some((p) => p.id === person) ? null : person;
  const move = (job: Job, change: Partial<Job>) =>
    client.update("jobs", job.id, change).catch(showError).then(reload);
  const page = { state, search, onToggle: () => setCollapsed((c) => !c) };

  return (
    <div className={collapsed ? "shell collapsed" : "shell"}>
      <Sidebar
        state={state}
        route={route}
        search={search}
        onSearch={setSearch}
        selected={selected}
        onSelect={(id) => {
          setPerson(id);
          if (route.page !== "jobs" && route.page !== "timeline" && route.page !== "board") location.hash = "#/";
        }}
      />
      <main>
        {route.page === "board" && <BoardPage key={route.board} board={route.board} {...page} person={selected} onMove={move} onShowStatus={setStatus} />}
        {route.page === "timeline" && <GanttPage {...page} person={selected} byPerson={route.byPerson === true} />}
        {route.page === "report" && <ReportPage {...page} kind={route.kind} />}
        {route.page === "jobs" && <JobsPage {...page} person={selected} status={status} onStatus={setStatus} />}
        {route.page === "people" && <PeoplePage {...page} />}
        {route.page === "job" && <JobPage key={`${route.id}/${route.status}`} {...page} id={route.id} status={route.status} onSaved={reload} />}
        {route.page === "person" && <PersonPage key={String(route.id)} {...page} id={route.id} onSaved={reload} />}
      </main>
    </div>
  );
}
