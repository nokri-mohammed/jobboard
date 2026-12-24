import { IconFileText, IconLayoutKanban, IconListCheck, IconPlus, IconSearch, IconUsers } from "@tabler/icons-react";
import { useState } from "react";
import { About } from "./About";
import { countClicks } from "./clicks";
import { fill, it } from "./it";
import logo from "./logo.svg";
import { href, type Route } from "./route";
import type { State } from "./types";
import { colourOf, isActive } from "./view";

const logoClick = countClicks(5, 600);

type Props = {
  state: State;
  route: Route;
  search: string;
  onSearch: (text: string) => void;
  selected: string | null;
  onSelect: (id: string | null) => void;
};

export function Sidebar({ state, route, search, onSearch, selected, onSelect }: Props) {
  const link = (to: Route, label: string, Icon: typeof IconUsers, current: boolean) => (
    <a className="nav" href={href(to)} aria-current={current ? "page" : undefined}>
      <Icon size={18} stroke={1.6} />
      {label}
    </a>
  );
  // Squadra rows filter the board and are drop targets for cards.
  const [about, setAbout] = useState(false);
  const member = (id: string, name: string, colour: string, drop: boolean) => (
    <button
      key={id}
      type="button"
      className="nav"
      aria-pressed={selected === id}
      data-person={drop ? id : undefined}
      onClick={() => onSelect(selected === id ? null : id)}
    >
      <span className="square" style={{ background: colour }} />
      <span>{name}</span>
    </button>
  );

  return (
    <aside>
      <About opened={about} onClose={() => setAbout(false)} />
      <div className="brand">
        <img className="logo" src={logo} alt="" draggable={false} onClick={() => logoClick(Date.now()) && setAbout(true)} />
        {it.appTitle}
      </div>
      <label className="side-search">
        <IconSearch size={18} stroke={1.6} />
        <input type="search" aria-label={it.search} placeholder={it.search} value={search} onChange={(e) => onSearch(e.target.value)} />
      </label>
      <div className="section">{it.boards}</div>
      <nav aria-label={it.boards}>
        {link({ page: "board", board: "quotes" }, it.quotes, IconFileText, route.page === "board" && route.board === "quotes")}
        {link({ page: "board", board: "work" }, it.work, IconLayoutKanban, route.page === "board" && route.board === "work")}
      </nav>
      <div className="section">{it.lists}</div>
      <nav aria-label={it.lists}>
        {link({ page: "jobs" }, it.jobs, IconListCheck, route.page === "jobs" || route.page === "job")}
        {link({ page: "people" }, it.people, IconUsers, route.page === "people" || route.page === "person")}
      </nav>
      <div className="section">
        {it.team}
        <a href={href({ page: "person", id: null })} aria-label={it.newPerson} title={it.newPerson}>
          <IconPlus size={18} stroke={1.6} />
        </a>
      </div>
      {state.people.filter(isActive).map((p) => member(p.id, p.nome, colourOf(p.id), true))}
      {member("", it.nobody, "#c9c9c9", true)}
    </aside>
  );
}
