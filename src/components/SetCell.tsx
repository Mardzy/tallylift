import { TableCell, mergeClasses } from "@fluentui/react-components";
import { useSheetStyles } from "./sheetStyles";
import type { SetGoal } from "../../lib/types";

// One set: today's weight and rep goal, an optional note, and what was actually
// lifted once it is reported. No goal means a blank cell (never "none" or a dash).
export interface SetCellProps {
  /** "Set 1" etc.; shown before the value on phones. */
  label: string;
  goal: SetGoal | undefined;
  /** What was lifted, "85 × 9", once reported. */
  did: string | undefined;
}

export default function SetCell({ label, goal, did }: SetCellProps) {
  const s = useSheetStyles();
  if (!goal) return <TableCell className={s.td} />;
  return (
    <TableCell className={mergeClasses(s.td, s.setCell)} data-l={label}>
      <div>
        <div className={s.set}>
          <span className={s.kg}>{goal.load}<i className={s.unit}>kg</i></span>
          <span className={s.reps}>× {goal.reps}</span>
        </div>
        {goal.note && <span className={s.note}>{goal.note}</span>}
        {did && <span className={s.did}>Did {did}</span>}
      </div>
    </TableCell>
  );
}
