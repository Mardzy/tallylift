import { ListGroup, ListRow } from '../../ui';
import { useProgressContext } from './progressContext';
import { recordLine } from './progressModel';

/** One row for each exercise ever logged: its heaviest set and, with weights, its best estimated 1RM. */
export function RecordList() {
  const records = useProgressContext(s => s.records);
  const units = useProgressContext(s => s.units);
  const mirrored = useProgressContext(s => s.mirrored);
  return (
    <ListGroup>
      {records.map(r => (
        <ListRow
          key={r.id}
          title={r.kit ? `${r.name}, ${r.kit}` : r.name}
          secondary={recordLine(r, units)}
          mirrored={mirrored}
        />
      ))}
    </ListGroup>
  );
}
