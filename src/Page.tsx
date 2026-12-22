// Frame for the screens that are not a session page: the app's theme, the coloured header band and a content column.
import { useEffect, type ReactNode } from "react";
import { FluentProvider, makeStaticStyles, makeStyles, tokens } from "@fluentui/react-components";
import Header from "./components/Header";
import { usePageStyles } from "./pages/pageStyles";
import { displayFont, sessionTheme } from "./theme";
import { useSettings } from "./settings";
import useDarkMode from "./useDarkMode";

/** Page resets (margin, box-sizing); every top-level screen calls it so a cold load looks the same. */
export const useGlobalStyles = makeStaticStyles({
  "*": { boxSizing: "border-box", minWidth: 0 },
  "html, body": { margin: 0 },
  body: { overflowX: "clip" },
});
const useStyles = makeStyles({
  page: { minHeight: "100vh", backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground1, font: "16px/1.5 Barlow, system-ui, sans-serif" },
  lead: { margin: "0 2px 14px", color: tokens.colorNeutralForeground3, fontSize: "15px" },
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: "12px",
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: "12px 14px 10px",
  },
  name: { font: `700 19px/1.15 ${displayFont}` },
  kit: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: tokens.colorNeutralForeground3 },
  count: { fontWeight: 600, color: tokens.colorNeutralForeground1, whiteSpace: "nowrap" },
});

/** Standard card used by list pages. */
export function useCards() {
  const { card, name, kit, count } = useStyles();
  return { card, name, kit, count };
}

/** Round red "+" button. Put it at the end of a row; the row mirrors in left-handed mode. */
export function AddButton({ href, label, onBand = false }: { href: string; label: string; onBand?: boolean }) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      style={{ flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, borderRadius: "50%", background: onBand ? tokens.colorNeutralForegroundOnBrand : tokens.colorBrandBackground, color: onBand ? tokens.colorBrandForeground1 : tokens.colorNeutralForegroundOnBrand, textDecoration: "none", boxShadow: tokens.shadow4 }}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 3v16M3 11h16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
    </a>
  );
}

export default function Page({ title, subtitle, lead, add, headerAction, children }: { title: string; subtitle?: string; lead?: string; add?: { href: string; label: string }; headerAction?: ReactNode; children: ReactNode }) {
  const { leftHanded } = useSettings();
  useGlobalStyles();
  const s = useStyles();
  const page = usePageStyles();
  const theme = sessionTheme("Pull A", useDarkMode()); // the app's red
  useEffect(() => {
    document.documentElement.style.background = theme.colorNeutralBackground3;
  }, [theme]);
  return (
    <FluentProvider theme={theme} className={s.page}>
      <Header title={title} {...(subtitle ? { date: subtitle } : {})} {...(add ? { action: <AddButton {...add} onBand /> } : headerAction ? { action: headerAction } : {})} />
      <main className={page.main}>
        <div className={page.wrap}>
          {lead && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexDirection: leftHanded ? "row-reverse" : "row", margin: "0 0 10px" }}>
              <p className={s.lead} style={{ flex: 1, margin: 0, textAlign: leftHanded ? "right" : "left" }}>{lead}</p>
            </div>
          )}
          {children}
        </div>
      </main>
    </FluentProvider>
  );
}
