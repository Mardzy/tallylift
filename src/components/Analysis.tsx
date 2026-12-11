import { makeStyles, tokens } from "@fluentui/react-components";
import { displayFont } from "../theme";
import { PHONE } from "./sheetStyles";
import type { ReviewData } from "../../lib/types";

// The review's opening card: the coach's analysis, and sessions per week beside it.
const useStyles = makeStyles({
  card: {
    display: "grid",
    gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)",
    gap: "24px 40px",
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: "14px",
    boxShadow: "0 1px 2px rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.06)",
    padding: "24px clamp(18px,3vw,32px)",
    [PHONE]: { gridTemplateColumns: "1fr" },
  },
  label: { font: "600 14px/1.2 Barlow, sans-serif", color: tokens.colorNeutralForeground3, margin: "0 0 10px" },
  p: { margin: "0 0 12px", fontSize: "17px" },
  ul: { margin: "0 0 12px", paddingLeft: "1.2em", fontSize: "17px" },
  weeks: { display: "flex", alignItems: "flex-end", gap: "8px", height: "120px" },
  week: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", gap: "4px" },
  bar: { width: "100%", maxWidth: "36px", borderRadius: "6px 6px 2px 2px", backgroundColor: tokens.colorBrandForeground1, minHeight: "3px" },
  count: { font: `700 18px/1 ${displayFont}` },
  name: { fontSize: "12px", color: tokens.colorNeutralForeground3 },
});

export default function Analysis({ analysis, weeks }: Pick<ReviewData, "analysis" | "weeks">) {
  const s = useStyles();
  const most = Math.max(1, ...weeks.map((w) => w.sessions));
  // Consecutive bullets become one list.
  const blocks: (string | string[])[] = [];
  for (const { text, bullet } of analysis) {
    const last = blocks.at(-1);
    if (bullet && Array.isArray(last)) last.push(text);
    else blocks.push(bullet ? [text] : text);
  }
  return (
    <section className={s.card}>
      <div>
        <h2 className={s.label}>What the coach saw</h2>
        {blocks.map((b, i) =>
          Array.isArray(b) ? (
            <ul key={i} className={s.ul}>{b.map((t) => <li key={t}>{t}</li>)}</ul>
          ) : (
            <p key={i} className={s.p}>{b}</p>
          ),
        )}
      </div>
      <div>
        <h2 className={s.label}>Sessions per week</h2>
        <div className={s.weeks} role="list">
          {weeks.map((w) => (
            <div key={w.week} className={s.week} role="listitem" aria-label={`${w.week}: ${w.sessions} sessions`}>
              <span className={s.count}>{w.sessions}</span>
              <span className={s.bar} style={{ height: `${(w.sessions / most) * 70}%` }} />
              <span className={s.name}>{w.week}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
