// Frame for the screens that are not a session page: the app's theme, the coloured header band and a content column.
import { useEffect, type ReactNode } from "react";
import { FluentProvider, makeStaticStyles, makeStyles, tokens } from "@fluentui/react-components";
import Header from "./components/Header";
import { useStyles as usePhone } from "./components/PhoneSession";
import { usePageStyles } from "./pages/pageStyles";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";

const useGlobalStyles = makeStaticStyles({
  "*": { boxSizing: "border-box", minWidth: 0 },
  "html, body": { margin: 0 },
  body: { overflowX: "clip" },
});
const useStyles = makeStyles({
  page: { minHeight: "100vh", backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground1, font: "16px/1.5 Barlow, system-ui, sans-serif" },
  lead: { margin: "0 2px 14px", color: tokens.colorNeutralForeground3, fontSize: "15px" },
});

/** Standard card used by list pages. */
export function useCards() {
  const p = usePhone();
  return { card: p.card, name: p.name, kit: p.kit, count: p.count };
}

export default function Page({ title, subtitle, lead, children }: { title: string; subtitle: string; lead?: string; children: ReactNode }) {
  useGlobalStyles();
  const s = useStyles();
  const page = usePageStyles();
  const theme = sessionTheme("Pull A", useDarkMode()); // the app's red
  useEffect(() => {
    document.documentElement.style.background = theme.colorNeutralBackground3;
  }, [theme]);
  return (
    <FluentProvider theme={theme} className={s.page}>
      <Header title={title} date={subtitle} />
      <main className={page.main}>
        <div className={page.wrap}>
          {lead && <p className={s.lead}>{lead}</p>}
          {children}
        </div>
      </main>
    </FluentProvider>
  );
}
