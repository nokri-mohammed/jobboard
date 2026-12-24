import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "./style.css";
import { createTheme, MantineProvider } from "@mantine/core";
import { DatesProvider } from "@mantine/dates";
import { Notifications } from "@mantine/notifications";
import dayjs from "dayjs";
import "dayjs/locale/it";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { createRoot } from "react-dom/client";
import { App } from "./App";

dayjs.extend(customParseFormat);

// Tells the program a window is open: the exe quits when the last one closes.
const stayConnected = () => {
  new WebSocket(`ws://${location.host}/api/presence`).onclose = () => setTimeout(stayConnected, 1000);
};
stayConnected();

const font = "Inter, 'Segoe UI', sans-serif";
const theme = createTheme({
  primaryColor: "indigo",
  fontFamily: font,
  headings: { fontFamily: font, fontWeight: "500" },
  defaultRadius: 8,
});

createRoot(document.getElementById("root")!).render(
  <MantineProvider theme={theme} forceColorScheme="light">
    <DatesProvider settings={{ locale: "it", firstDayOfWeek: 1 }}>
      <Notifications position="bottom-center" />
      <App />
    </DatesProvider>
  </MantineProvider>,
);
