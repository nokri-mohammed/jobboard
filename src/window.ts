// The program window on Windows: Edge in "app" mode, and message boxes since there is no console.
import { existsSync } from "node:fs";
import { it } from "./ui/it";

type Env = Record<string, string | undefined>;

export function findEdge(env: Env, exists: (path: string) => boolean = existsSync): string | null {
  for (const root of [env["ProgramFiles(x86)"], env.ProgramFiles, env.LOCALAPPDATA]) {
    if (!root) continue;
    const path = `${root}\\Microsoft\\Edge\\Application\\msedge.exe`;
    if (exists(path)) return path;
  }
  return null;
}

// Its own profile, so the program window stays apart from the user's browsing.
export const edgeArgs = (url: string, home: string) => [
  `--app=${url}`,
  `--user-data-dir=${home}\\finestra`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-background-mode",
  "--disable-sync",
  "--disable-features=Translate",
  "--lang=it",
  "--window-size=1400,900",
];

/** Without Edge, the normal browser is used. */
export function openWindow(url: string): void {
  const edge = findEdge(process.env);
  if (edge && process.env.LOCALAPPDATA) {
    Bun.spawn([edge, ...edgeArgs(url, `${process.env.LOCALAPPDATA}\\GestioneLavori`)]);
  } else {
    Bun.spawn(["cmd", "/c", "start", "", url]);
  }
}

/** Resolves when the user presses OK. The text travels in variables, never inside the script. */
export async function messageBox(text: string): Promise<void> {
  const script =
    "Add-Type -AssemblyName PresentationFramework; [void][System.Windows.MessageBox]::Show($env:JB_TEXT, $env:JB_TITLE)";
  await Bun.spawn(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", script], {
    env: { ...process.env, JB_TEXT: text, JB_TITLE: it.appTitle },
    windowsHide: true,
  }).exited;
}
