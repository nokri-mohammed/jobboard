import { Modal } from "@mantine/core";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { BuildInfo } from "../buildInfo";
import { it } from "./it";

export function About({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const [info, setInfo] = useState<BuildInfo>();
  useEffect(() => {
    if (opened) fetch("/api/about").then((r) => r.json()).then(setInfo, () => setInfo(undefined));
  }, [opened]);

  const rows = info && [
    [it.about.version, info.version],
    [it.about.built, info.built ? dayjs(info.built).format("DD/MM/YYYY HH:mm") : it.about.dev],
    [it.about.commit, info.commit || it.about.dev],
  ];
  return (
    <Modal opened={opened} onClose={onClose} title={it.about.title} centered>
      <dl className="about">
        {rows?.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
