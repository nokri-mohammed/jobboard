import { Alert, Button, Checkbox, Group, Select, SimpleGrid, Stack, Textarea, TextInput } from "@mantine/core";
import { useState } from "react";
import { PRIORITIES } from "../schema";
import { client } from "./client";
import { DateField } from "./DateField";
import { changedFields } from "./form";
import { Header } from "./Header";
import { History } from "./History";
import { it } from "./it";
import { href, type Route } from "./route";
import type { Job, State } from "./types";
import { isActive } from "./view";

type PageProps = { state: State; onToggle: () => void; onSaved: () => Promise<unknown> };

const go = (to: Route) => (location.hash = href(to));

type ShellProps = PageProps & {
  title: string;
  colour: string;
  list: Route;
  save: () => Promise<unknown>;
  remove?: () => Promise<unknown>;
  children: React.ReactNode;
};

function EditShell({ title, colour, list, state, onToggle, onSaved, save, remove, children }: ShellProps) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // Back to where the user came from (board or table).
  const leave = () => (history.length > 1 ? history.back() : go(list));

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await onSaved();
      leave();
    } catch (e) {
      setError(e instanceof Error ? e.message : it.unexpected);
      setBusy(false);
    }
  };

  return (
    <>
      <Header title={title} colour={colour} state={state} onToggle={onToggle}>
        <Button variant="default" onClick={leave}>{it.back}</Button>
      </Header>
      <form
        className="edit"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) run(save);
        }}
      >
        <Stack gap="md">
          {children}
          {error && <Alert color="red" role="alert">{error}</Alert>}
          <Group justify="space-between">
            <Group>
              <Button type="submit" loading={busy}>{it.save}</Button>
              <Button variant="default" onClick={leave}>{it.cancel}</Button>
            </Group>
            {remove && (
              <Button color="red" variant={confirming ? "filled" : "subtle"} disabled={busy} onClick={() => (confirming ? run(remove) : setConfirming(true))}>
                {confirming ? it.confirmRemove : it.remove}
              </Button>
            )}
          </Group>
        </Stack>
      </form>
    </>
  );
}

const Missing = ({ state, onToggle }: PageProps) => (
  <>
    <Header title={it.missing} colour="#c9c9c9" state={state} onToggle={onToggle} />
  </>
);

// A value typed by hand in the CSV stays selectable, so saving does not change it.
const withCurrent = (options: { value: string; label: string }[], value: string) =>
  !value || options.some((o) => o.value === value) ? options : [...options, { value, label: value }];

const NOBODY = "none";

export function JobPage(props: PageProps & { id: string | null; status?: string }) {
  const { state, id, status } = props;
  const job = state.jobs.find((j) => j.id === id);
  const [form, setForm] = useState(
    () =>
      job ?? {
        titolo: "", cliente: "", importo: "", descrizione: "", stato: status ?? state.statuses[0]?.id ?? "", priorita: "Media",
        responsabile: "", inizio: "", fine: "", note: "",
      },
  );
  const [opened] = useState(form);
  if (id !== null && !job) return <Missing {...props} />;

  const set = (name: keyof Job, value: string) => setForm((f) => ({ ...f, [name]: value }));
  const text = (name: "titolo" | "cliente" | "importo" | "descrizione" | "note") => ({
    label: it.fields[name],
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(name, e.currentTarget.value),
  });
  const owners = state.people.filter((p) => isActive(p) || p.id === form.responsabile);

  return (
    <>
    <EditShell
      {...props}
      title={job ? job.titolo : it.newJob}
      colour="#6a9bd1"
      list={{ page: "jobs" }}
      save={() => (job ? client.update("jobs", job.id, changedFields(opened, form)) : client.add("jobs", form))}
      remove={job ? () => client.remove("jobs", job.id) : undefined}
    >
      <TextInput {...text("titolo")} autoFocus={!job} />
      <TextInput {...text("cliente")} />
      <TextInput {...text("importo")} placeholder={it.amountPlaceholder} inputMode="decimal" />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label={it.fields.stato} allowDeselect={false}
          data={withCurrent(state.statuses.map((s) => ({ value: s.id, label: s.nome })), form.stato)}
          value={form.stato || null} onChange={(v) => set("stato", v ?? "")}
        />
        <Select
          label={it.fields.priorita} allowDeselect={false}
          data={withCurrent(PRIORITIES.map((p) => ({ value: p, label: p })), form.priorita)}
          value={form.priorita || null} onChange={(v) => set("priorita", v ?? "")}
        />
      </SimpleGrid>
      <Select
        label={it.fields.responsabile} allowDeselect={false}
        data={withCurrent([{ value: NOBODY, label: it.nobody }, ...owners.map((p) => ({ value: p.id, label: p.nome }))], form.responsabile)}
        value={form.responsabile || NOBODY} onChange={(v) => set("responsabile", v === NOBODY ? "" : (v ?? ""))}
      />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <DateField label={it.fields.inizio} value={form.inizio} onChange={(v) => set("inizio", v)} />
        <DateField label={it.fields.fine} value={form.fine} onChange={(v) => set("fine", v)} />
      </SimpleGrid>
      <Textarea {...text("descrizione")} autosize minRows={3} />
      <Textarea {...text("note")} autosize minRows={3} />
    </EditShell>
    {job && <History id={job.id} />}
    </>
  );
}

export function PersonPage(props: PageProps & { id: string | null }) {
  const { state, id } = props;
  const person = state.people.find((p) => p.id === id);
  const [form, setForm] = useState(() => person ?? { nome: "", ruolo: "", attivo: "si" });
  const [opened] = useState(form);
  if (id !== null && !person) return <Missing {...props} />;
  const jobs = state.jobs.filter((j) => j.responsabile === id);

  return (
    <>
      <EditShell
        {...props}
        title={person ? person.nome : it.newPerson}
        colour="#b267cf"
        list={{ page: "people" }}
        save={() => (person ? client.update("people", person.id, changedFields(opened, form)) : client.add("people", form))}
        remove={person ? () => client.remove("people", person.id) : undefined}
      >
        <TextInput label={it.fields.nome} autoFocus={!person} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.currentTarget.value })} />
        <TextInput label={it.fields.ruolo} value={form.ruolo} onChange={(e) => setForm({ ...form, ruolo: e.currentTarget.value })} />
        <Checkbox
          label={it.fields.attivo}
          checked={form.attivo.toLowerCase() !== "no"}
          onChange={(e) => setForm({ ...form, attivo: e.currentTarget.checked ? "si" : "no" })}
        />
      </EditShell>
      {jobs.length > 0 && (
        <section className="edit">
          <h2>{it.personJobs}</h2>
          <ul>
            {jobs.map((j) => (
              <li key={j.id}>
                <a href={href({ page: "job", id: j.id })}>{j.titolo}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
