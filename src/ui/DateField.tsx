import { ActionIcon, Popover, TextInput } from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { IconCalendar } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useState } from "react";
import { isIsoDate } from "../dates";
import { readDate } from "./form";
import { it } from "./it";

const show = (value: string) => (isIsoDate(value) ? dayjs(value).format("DD/MM/YYYY") : value);

// What is typed is never thrown away: a date that is not understood is kept, and saving refuses it.
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(() => show(value));
  const [open, setOpen] = useState(false);
  return (
    <TextInput
      label={label}
      placeholder={it.datePlaceholder}
      value={text}
      error={readDate(text) === null}
      onChange={(e) => {
        setText(e.currentTarget.value);
        onChange(readDate(e.currentTarget.value) ?? e.currentTarget.value);
      }}
      onBlur={() => setText((t) => show(readDate(t) ?? t))}
      rightSection={
        <Popover opened={open} onChange={setOpen} position="bottom-end">
          <Popover.Target>
            <ActionIcon variant="subtle" color="gray" aria-label={label} onClick={() => setOpen((o) => !o)}>
              <IconCalendar size={18} stroke={1.6} />
            </ActionIcon>
          </Popover.Target>
          <Popover.Dropdown>
            <DatePicker
              value={isIsoDate(value) ? value : null}
              defaultDate={isIsoDate(value) ? value : undefined}
              onChange={(v) => {
                setText(show(v ?? ""));
                onChange(v ?? "");
                setOpen(false);
              }}
            />
          </Popover.Dropdown>
        </Popover>
      }
    />
  );
}
