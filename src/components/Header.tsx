import { makeStyles, tokens } from "@fluentui/react-components";
import { displayFont } from "../theme";
import { useSettings } from "../settings";
import { PHONE } from "./sheetStyles";

// The coloured band at the top: page title, date line and reminder chips.
// Its colour is the theme's brand colour, picked from the session name (theme.ts).
// On a phone it shrinks to one line (title and date); the chips are left out.
const useStyles = makeStyles({
  band: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    padding: "clamp(24px,4vw,44px) max(5vw,16px) clamp(64px,7vw,92px)",
    [PHONE]: { padding: "14px 14px 12px" },
  },
  row: {
    maxWidth: "1080px",
    margin: "0 auto",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "12px 32px",
    [PHONE]: { flexWrap: "nowrap", alignItems: "baseline", gap: "12px" },
  },
  title: { font: `800 clamp(44px,7vw,72px)/1 ${displayFont}`, letterSpacing: "-.01em", margin: 0, [PHONE]: { fontSize: "30px" } },
  titleBlock: { [PHONE]: { display: "flex", alignItems: "baseline", gap: "10px" } },
  date: { font: `600 20px/1.2 ${displayFont}`, opacity: 0.92, marginTop: "6px", [PHONE]: { fontSize: "16px", marginTop: 0 } },
  chips: { display: "flex", flexWrap: "wrap", gap: "8px", [PHONE]: { display: "none" } },
  chip: {
    backgroundColor: "rgba(0,0,0,.14)",
    borderRadius: "999px",
    padding: "6px 14px",
    fontSize: "14px",
    fontWeight: 500,
    whiteSpace: "nowrap",
  },
});

const SESSION_CHIPS = ["5 easy warm-up reps first", "Every set to technical failure"];

export interface HeaderProps {
  title: string;
  /** "Tuesday 8 December" */
  date?: string;
  /** A control at the end of the title row, such as the round + button (mirrored left in left-handed mode). */
  action?: React.ReactNode;
  /** Defaults to the session reminders. */
  chips?: string[];
}

export default function Header({ title, date, action, chips = SESSION_CHIPS }: HeaderProps) {
  const s = useStyles();
  const { leftHanded } = useSettings();
  return (
    <header className={s.band}>
      <div className={s.row}>
        <div className={s.titleBlock}>
          <h1 className={s.title}>{title}</h1>
          {date && <div className={s.date}>{date}</div>}
        </div>
        {action && <div style={{ flex: "none", alignSelf: "center", order: leftHanded ? -1 : 0 }}>{action}</div>}
        <div className={s.chips}>
          {chips.map((c) => <span key={c} className={s.chip}>{c}</span>)}
        </div>
      </div>
    </header>
  );
}
