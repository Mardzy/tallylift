import { formatDate } from "../../lib/dates";
import { Badge, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { displayFont, sessionColour } from "../theme";
import { PHONE, useSheetStyles } from "./sheetStyles";
import type { ReviewLift, Trend } from "../../lib/types";

// Every exercise done in the review period, grouped by session: set 1 the first and the
// latest time, and the trend. Same sheet look as the session page.
const TREND: Record<Exclude<Trend, "once">, { label: string; color: "success" | "danger" | "informative" }> = {
  up: { label: "Up", color: "success" },
  flat: { label: "Flat", color: "informative" },
  down: { label: "Down", color: "danger" },
};

const useStyles = makeStyles({
  // The session page swaps the sheet for cards on a phone; the review has no cards, so its sheet stays, as stacked rows.
  sheet: { [PHONE]: { display: "block" } },
  group: { backgroundColor: tokens.colorNeutralBackground2, [PHONE]: { display: "block", padding: "10px 16px" } },
  groupCell: { font: `700 16px/1.2 ${displayFont}`, letterSpacing: ".04em", textTransform: "uppercase", padding: "10px 18px", [PHONE]: { padding: 0 } },
  dot: { display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", marginRight: "8px" },
  set: { font: `700 20px/1.1 ${displayFont}`, color: tokens.colorNeutralForeground1, fontVariantNumeric: "tabular-nums" },
});

export default function ReviewLifts({ lifts }: { lifts: ReviewLift[] }) {
  const sheet = useSheetStyles();
  const s = useStyles();
  const groups = [...new Set(lifts.map((l) => l.session))];
  return (
    <section className={mergeClasses(sheet.sheet, s.sheet)} aria-label="Lifts">
      <div className={sheet.scroll}>
        <Table className={sheet.table} aria-label="Lifts in the period">
          <TableHeader className={sheet.head}>
            <TableRow className={sheet.headRow}>
              {["Exercise", "Sessions", "First", "Latest", "Trend"].map((c) => (
                <TableHeaderCell key={c} className={sheet.th} button={{ className: sheet.thButton }}>{c}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className={sheet.body}>
            {groups.map((g) => [
              <TableRow key={g} className={mergeClasses(sheet.row, s.group)}>
                <TableCell className={s.groupCell} colSpan={5}>
                  <span className={s.dot} style={{ backgroundColor: sessionColour(g).bg }} />
                  {g}
                </TableCell>
              </TableRow>,
              ...lifts.filter((l) => l.session === g).map((l) => <LiftRow key={l.id} lift={l} />),
            ])}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function LiftRow({ lift }: { lift: ReviewLift }) {
  const sheet = useSheetStyles();
  const s = useStyles();
  const { name, kit, side, times, first, latest, trend } = lift;
  const once = trend === "once";
  return (
    <TableRow className={sheet.row}>
      <TableCell className={mergeClasses(sheet.td, sheet.exerciseCell)}>
        <span className={sheet.name}>{name}</span>
        {(kit || side) && (
          <span className={sheet.tag}>
            {kit && <span>{kit}</span>}
            {side && <Badge className={sheet.side} appearance="filled" shape="circular">{side}</Badge>}
          </span>
        )}
      </TableCell>
      <TableCell className={mergeClasses(sheet.td, sheet.prev)} data-l="Sessions">{times}</TableCell>
      <TableCell className={mergeClasses(sheet.td, sheet.prev)} data-l={once ? "" : "First"}>
        {!once && <div><b className={s.set}>{first.set}</b><small className={sheet.prevDate}>{formatDate(first.date)}</small></div>}
      </TableCell>
      <TableCell className={mergeClasses(sheet.td, sheet.prev)} data-l="Latest">
        <div><b className={s.set}>{latest.set}</b><small className={sheet.prevDate}>{formatDate(latest.date)}</small></div>
      </TableCell>
      <TableCell className={mergeClasses(sheet.td, sheet.prev)} data-l={once ? "" : "Trend"}>
        {!once && <Badge appearance="tint" color={TREND[trend].color}>{TREND[trend].label}</Badge>}
      </TableCell>
    </TableRow>
  );
}
