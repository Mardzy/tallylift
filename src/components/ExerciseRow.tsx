import { Badge, TableCell, TableRow, mergeClasses } from "@fluentui/react-components";
import SetCell from "./SetCell";
import { useSheetStyles } from "./sheetStyles";
import type { SessionRow } from "../../lib/types";

// One exercise: name + equipment, last time's sets, then today's goal for each set.
// Once sets are reported today ("did"), the row gets a green edge.
export default function ExerciseRow({ row, labels }: { row: SessionRow; labels: readonly string[] }) {
  const s = useSheetStyles();
  const { name, kit, side, previous, previousDate, goals, did } = row;
  return (
    <TableRow className={mergeClasses(s.row, did !== null && s.done)}>
      <TableCell className={mergeClasses(s.td, s.exerciseCell)}>
        <span className={s.name}>{name}</span>
        {(kit || side) && (
          <span className={s.tag}>
            {kit && <span>{kit}</span>}
            {side && <Badge className={s.side} appearance="filled" shape="circular">{side}</Badge>}
          </span>
        )}
      </TableCell>
      <TableCell className={mergeClasses(s.td, s.prev)} data-l="Previous">
        <div>
          <b className={s.prevSets}>{previous.join(", ")}</b>
          <small className={s.prevDate}>{previousDate}</small>
        </div>
      </TableCell>
      {labels.map((label, i) => (
        <SetCell key={label} label={label} goal={goals[i]} did={did?.[i]} />
      ))}
    </TableRow>
  );
}
