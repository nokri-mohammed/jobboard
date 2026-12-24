import { Table } from "@mantine/core";
import { useEffect, useState } from "react";
import { showAmount } from "../amount";
import { client } from "./client";
import { it } from "./it";
import type { Change } from "./types";
import { formatDate } from "./view";

// "2026-12-17 15:42:05" becomes "17/12/2026 15:42"; anything retyped by hand is shown as it is.
const when = (value: string) => {
  const [day = "", time = ""] = value.split(" ");
  return `${formatDate(day)} ${time.slice(0, 5)}`;
};

export function History({ id }: { id: string }) {
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    client.history(id).then(setChanges, (e: Error) => setError(e.message));
  }, [id]);

  const value = (c: Change, v: string) =>
    (c.campo === "importo" ? showAmount(v) : formatDate(v)) || (c.campo === "responsabile" ? it.nobody : it.empty);
  const what = (c: Change) =>
    c.campo === "creato" ? it.created : c.campo === "eliminato" ? it.deleted : ((it.fields as Record<string, string>)[c.campo] ?? c.campo);

  return (
    <section className="edit history">
      <h2>{it.history}</h2>
      {error && <p className="hint">{error}</p>}
      {changes?.length === 0 && <p className="hint">{it.noHistory}</p>}
      {changes && changes.length > 0 && (
        <Table verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{it.when}</Table.Th>
              <Table.Th>{it.what}</Table.Th>
              <Table.Th>{it.change}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {changes.map((c, i) => (
              <Table.Tr key={i}>
                <Table.Td className="when">{when(c.quando)}</Table.Td>
                <Table.Td>{what(c)}</Table.Td>
                <Table.Td>{c.campo === "creato" || c.campo === "eliminato" ? "" : `${value(c, c.prima)} → ${value(c, c.dopo)}`}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </section>
  );
}
