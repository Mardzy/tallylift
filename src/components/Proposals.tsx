import { Badge, Card, makeStyles, tokens } from "@fluentui/react-components";
import { displayFont } from "../theme";
import type { Proposal } from "../../lib/types";

// The review's numbered programme changes: point or structural, why, and what was decided.
// Nothing here changes the programme; /coach:review asks about each one separately.
const useStyles = makeStyles({
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,20em),1fr))", gap: "12px" },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: "12px",
    padding: "16px 18px",
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: "none",
    "::after": { display: "none" },
  },
  top: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" },
  n: { font: `800 22px/1 ${displayFont}`, color: tokens.colorNeutralForeground3, marginRight: "2px" },
  change: { font: `700 20px/1.2 ${displayFont}`, margin: 0 },
  why: { fontSize: "15px", color: tokens.colorNeutralForeground3, margin: 0 },
  none: { color: tokens.colorNeutralForeground3, margin: 0 },
});

/** Badge colour by the decision's first word. */
function decisionColor(decision: string): "success" | "danger" | "warning" | "subtle" {
  const word = decision.toLowerCase();
  if (word.startsWith("applied") || word.startsWith("accepted")) return "success";
  if (word.startsWith("declined") || word.startsWith("rejected")) return "danger";
  if (word.startsWith("undecided")) return "subtle";
  return "warning";
}

export default function Proposals({ proposals }: { proposals: Proposal[] }) {
  const s = useStyles();
  if (!proposals.length) return <p className={s.none}>No changes proposed: the programme stays as it is.</p>;
  return (
    <div className={s.grid}>
      {proposals.map((p, i) => (
        <Card key={i} className={s.card} appearance="outline">
          <div className={s.top}>
            <span className={s.n}>{i + 1}</span>
            <Badge appearance="outline" color={p.kind === "structural" ? "important" : "informative"}>
              {p.kind === "structural" ? "Structural" : "Point"}
            </Badge>
            <Badge appearance="tint" color={decisionColor(p.decision)}>{p.decision}</Badge>
          </div>
          <h3 className={s.change}>{p.change}</h3>
          {p.why && <p className={s.why}>{p.why}</p>}
        </Card>
      ))}
    </div>
  );
}
