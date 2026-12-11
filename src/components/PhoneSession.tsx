import { Badge, makeStyles, mergeClasses, shorthands, tokens } from "@fluentui/react-components";
import { displayFont } from "../theme";
import { PHONE } from "./sheetStyles";
import { currentIndex } from "../../lib/session";
import type { SessionRow } from "../../lib/types";

// The session on a phone (under 640px), built to be read between sets:
// - done exercises collapse to one line with what was lifted (tap to open);
// - the current exercise (the first not reported) is open and outlined in the session colour;
// - the ones still to come stay open but quieter.
// Each exercise is a small table, one line per set: last time, today's target, what was done.
export const useStyles = makeStyles({
  root: { display: "none", [PHONE]: { display: "block" } },
  intro: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    fontSize: "13px",
    color: tokens.colorNeutralForeground3,
    margin: "0 2px 10px",
  },
  count: { fontWeight: 600, color: tokens.colorNeutralForeground1, whiteSpace: "nowrap" },
  list: { display: "flex", flexDirection: "column", gap: "8px", margin: 0, padding: 0, listStyle: "none" },

  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: "12px",
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    padding: "12px 14px 10px",
  },
  current: {
    ...shorthands.borderColor(tokens.colorBrandBackground),
    boxShadow: `0 0 0 1px ${tokens.colorBrandBackground}`,
    padding: "14px 14px 12px",
  },
  nowTag: {
    display: "block",
    font: `700 12px/1 Barlow, sans-serif`,
    letterSpacing: ".08em",
    textTransform: "uppercase",
    color: tokens.colorBrandForeground1,
    marginBottom: "6px",
  },
  titleRow: { display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: "8px", rowGap: "2px" },
  name: { font: `700 19px/1.15 ${displayFont}` },
  nameCurrent: { fontSize: "23px" },
  kit: { display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", color: tokens.colorNeutralForeground3 },
  side: {
    fontSize: "11px",
    fontWeight: 600,
    color: tokens.colorNeutralForeground3,
    backgroundColor: tokens.colorNeutralBackground6,
    padding: "0 7px",
    height: "auto",
    ...shorthands.borderColor("transparent"),
  },

  // The set table
  table: { width: "100%", borderCollapse: "collapse", marginTop: "8px", fontVariantNumeric: "tabular-nums" },
  th: {
    font: "600 11px/1.2 Barlow, sans-serif",
    letterSpacing: ".04em",
    textTransform: "uppercase",
    color: tokens.colorNeutralForeground3,
    textAlign: "left",
    padding: "0 0 4px",
    whiteSpace: "nowrap",
  },
  thDate: { fontWeight: 500, textTransform: "none", letterSpacing: 0 },
  td: {
    padding: "5px 0",
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`,
    verticalAlign: "baseline",
    whiteSpace: "nowrap",
  },
  setNo: { width: "2.2em", fontSize: "14px", fontWeight: 600, color: tokens.colorNeutralForeground3 },
  last: { width: "30%", fontSize: "14px", color: tokens.colorNeutralForeground3 },
  target: { font: `700 19px/1.1 ${displayFont}`, color: tokens.colorNeutralForeground1 },
  targetCurrent: { fontSize: "22px" },
  note: { display: "block", font: "500 12px/1.2 Barlow, sans-serif", color: tokens.colorNeutralForeground3, marginTop: "2px" },
  didHead: { textAlign: "right", color: tokens.colorPaletteGreenForeground1 },
  did: { width: "26%", textAlign: "right", fontSize: "15px", fontWeight: 600, color: tokens.colorPaletteGreenForeground1 },

  // A done exercise: one line, opens to its table
  done: { padding: 0, backgroundColor: tokens.colorNeutralBackground2 },
  summary: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px 14px",
    cursor: "pointer",
    listStyle: "none",
    "::-webkit-details-marker": { display: "none" },
  },
  tick: {
    flex: "none",
    display: "grid",
    placeItems: "center",
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    backgroundColor: tokens.colorPaletteGreenBackground3,
    color: tokens.colorNeutralForegroundOnBrand,
    fontSize: "12px",
    fontWeight: 700,
  },
  doneName: { flex: "1 1 auto", font: `600 16px/1.2 ${displayFont}`, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  doneSets: { flex: "none", fontSize: "13px", fontWeight: 600, color: tokens.colorPaletteGreenForeground1 },
  doneBody: { padding: "0 14px 10px" },
});

const shortSet = (s: string | undefined): string => (s ?? "").replace(/ × /g, "×");

export function Kit({ row }: { row: SessionRow }) {
  const s = useStyles();
  if (!row.kit && !row.side) return null;
  return (
    <span className={s.kit}>
      {row.kit}
      {row.side && <Badge className={s.side} appearance="filled" shape="circular">{row.side}</Badge>}
    </span>
  );
}

export function SetTable({ row, current, onEdit, active }: { row: SessionRow; current: boolean; onEdit?: (set: number) => void; active?: number | undefined }) {
  const s = useStyles();
  const lines = Math.max(row.goals.length, row.did?.length ?? 0);
  return (
    <table className={s.table}>
      <thead>
        <tr>
          <th className={s.th} scope="col">Set</th>
          <th className={s.th} scope="col">
            Last {row.previousDate && <span className={s.thDate}>· {row.previousDate}</span>}
          </th>
          <th className={s.th} scope="col">Today</th>
          <th className={mergeClasses(s.th, s.didHead)} scope="col">{row.did ? "Did" : ""}</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: lines }, (_, i) => {
          const goal = row.goals[i];
          return (
            <tr key={i} style={active === i ? { background: tokens.colorNeutralBackground2 } : undefined}>
              <td className={mergeClasses(s.td, s.setNo)}>{i + 1}</td>
              <td className={mergeClasses(s.td, s.last)}>{row.previous[i] ?? ""}</td>
              <td className={mergeClasses(s.td, s.target, current && s.targetCurrent)}>
                {goal && `${goal.load} × ${goal.reps}`}
                {goal?.note && <span className={s.note}>{goal.note}</span>}
              </td>
              <td className={mergeClasses(s.td, s.did)}>
                {onEdit && row.did?.[i] ? (
                  <button type="button" aria-label={`Edit set ${i + 1}`} onClick={() => onEdit(i)} style={{ all: "unset", cursor: "pointer", minHeight: 40, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {row.did[i]} ✎
                  </button>
                ) : (
                  (row.did?.[i] ?? "")
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function PhoneSession({ rows }: { rows: SessionRow[] }) {
  const s = useStyles();
  const now = currentIndex(rows);
  const doneCount = rows.filter((r) => r.did !== null).length;
  return (
    <section className={s.root} aria-label="Today's sets">
      <div className={s.intro}>
        <span>5 easy warm-up reps · every set to failure</span>
        <span className={s.count}>{doneCount}/{rows.length} done</span>
      </div>
      <ol className={s.list}>
        {rows.map((row, i) =>
          row.did !== null ? (
            <li key={row.id}>
              <details className={mergeClasses(s.card, s.done)}>
                <summary className={s.summary}>
                  <span className={s.tick} aria-label="Done">✓</span>
                  <span className={s.doneName}>{row.name}</span>
                  <span className={s.doneSets}>{row.did.map(shortSet).join(" · ")}</span>
                </summary>
                <div className={s.doneBody}>
                  <Kit row={row} />
                  <SetTable row={row} current={false} />
                </div>
              </details>
            </li>
          ) : (
            <li key={row.id} className={mergeClasses(s.card, i === now && s.current)} aria-current={i === now ? "step" : undefined}>
              {i === now && <span className={s.nowTag}>Now</span>}
              <div className={s.titleRow}>
                <span className={mergeClasses(s.name, i === now && s.nameCurrent)}>{row.name}</span>
                <Kit row={row} />
              </div>
              <SetTable row={row} current={i === now} />
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
