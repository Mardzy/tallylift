import { Table, TableBody, TableHeader, TableHeaderCell, TableRow } from "@fluentui/react-components";
import ExerciseRow from "./ExerciseRow";
import { SET_LABELS, useSheetStyles } from "./sheetStyles";
import type { SessionRow } from "../../lib/types";

// The white sheet: one row per exercise. On phones each row becomes a card.
export default function SessionSheet({ rows, setCount }: { rows: SessionRow[]; setCount: number }) {
  const labels = SET_LABELS.slice(0, setCount);
  const s = useSheetStyles();
  return (
    <section className={s.sheet}>
      <div className={s.scroll}>
        <Table className={s.table} aria-label="Today's sets">
          <TableHeader className={s.head}>
            <TableRow className={s.headRow}>
              {["Exercise", "Previous", ...labels].map((c) => (
                <TableHeaderCell key={c} className={s.th} button={{ className: s.thButton }}>{c}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className={s.body}>
            {rows.map((row) => <ExerciseRow key={row.id} row={row} labels={labels} />)}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
