import { ActionIcon, Alert } from "@mantine/core";
import { IconAlertTriangle, IconChevronsLeft, IconChevronsRight } from "@tabler/icons-react";
import { it } from "./it";
import type { State } from "./types";

type Props = { title: string; colour: string; state: State; onToggle: () => void; children?: React.ReactNode };

export function Header({ title, colour, state, onToggle, children }: Props) {
  return (
    <>
      <header className="page-head">
        <ActionIcon className="menu-toggle" variant="subtle" color="dark" size={36} aria-label={it.toggleSidebar} title={it.toggleSidebar} onClick={onToggle}>
          {/* The stylesheet shows the arrow that matches the menu being open or closed. */}
          <IconChevronsLeft className="when-open" size={28} stroke={1.5} />
          <IconChevronsRight className="when-closed" size={28} stroke={1.5} />
        </ActionIcon>
        <span className="swatch" style={{ background: colour }} />
        <h1>{title}</h1>
        <div className="head-actions">{children}</div>
      </header>
      {state.errors.map((text) => (
        <Alert key={text} color="red" variant="light" icon={<IconAlertTriangle />} mx={38} mb="sm">
          {text}
        </Alert>
      ))}
    </>
  );
}
