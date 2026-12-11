import { Card, makeStyles, tokens } from "@fluentui/react-components";
import { displayFont } from "../theme";
import { PHONE } from "./sheetStyles";

// The rule cards under the sheet. Edit RULES to match your own programme.
// The "Set 3" card only shows when the session has a set 3.
const RULES: [title: string, text: string][] = [
  ["Set 1", "Top set, max effort, 6–10 clean full-range reps."],
  ["Set 2", "Walk the gym first, then 6–10 clean reps to technical failure."],
  ["Set 3", "Presses and pulldowns only: 30 s rest, set 2 weight, beat last time's count."],
  ["Progress", "10 clean reps on a set moves that set up next time. Under 6 goes back down."],
];

const useStyles = makeStyles({
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,13em),1fr))",
    gap: "12px",
    marginTop: "20px",
    [PHONE]: { gap: "6px", marginTop: "16px" },
  },
  card: {
    display: "block",
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: "12px",
    padding: "16px 18px",
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: "none",
    "::after": { display: "none" },
    [PHONE]: { padding: "8px 12px", borderRadius: "10px", lineHeight: 1.35 },
  },
  title: { display: "block", font: `700 18px/1.2 ${displayFont}`, marginBottom: "4px", [PHONE]: { display: "inline", fontSize: "15px", marginRight: "6px" } },
  text: { fontSize: "15px", color: tokens.colorNeutralForeground3, [PHONE]: { fontSize: "13px" } },
});

export default function Rules({ setCount }: { setCount: number }) {
  const s = useStyles();
  return (
    <div className={s.grid}>
      {RULES.filter(([title]) => setCount > 2 || title !== "Set 3").map(([title, text]) => (
        <Card key={title} className={s.card} appearance="outline">
          <b className={s.title}>{title}</b>
          <span className={s.text}>{text}</span>
        </Card>
      ))}
    </div>
  );
}
