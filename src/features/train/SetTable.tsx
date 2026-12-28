import { Caption1 } from '@fluentui/react-components';
import { showLoad, showSet } from '../../../lib/units';
import type { SessionRow } from '../../../lib/types';
import { LoggedSet } from './LoggedSet';
import { SetNoteText } from './SetNoteText';
import { strings } from './strings';
import { WarmupRows } from './WarmupRows';
import { useSetTableStyles } from './useSetTableStyles.styles';
import { useTrainContext } from './TrainContext';

/** One row per set: Set, Last (muted) and Today (Logged on a past day). A logged set replaces its target; tap it to edit. */
export function SetTable({ row, className }: { row: SessionRow; className?: string }) {
  const c = useSetTableStyles({ className });
  const units = useTrainContext(s => s.units);
  const past = useTrainContext(s => s.past ?? false);
  const done = useTrainContext(s => s.train.isRowDone(row));
  const editing = useTrainContext(s => s.train.editing);
  const startEdit = useTrainContext(s => s.train.startEdit);
  const active = editing ?? (done ? null : (row.did?.length ?? 0));
  const lines = Math.max(row.goals.length, row.did?.length ?? 0);
  const hasLast = row.previous.length > 0;
  return (
    <table className={c.root}>
      <thead>
        <tr>
          <th scope="col" className={`${c.head} ${c.cell}`}>
            {strings.tableSet}
          </th>
          {hasLast && (
            <th scope="col" className={`${c.head} ${c.cell}`}>
              {strings.tableLast} {row.previousDate && <span>{strings.lastDate(row.previousDate)}</span>}
            </th>
          )}
          <th scope="col" className={`${c.head} ${c.cell}`}>
            {past ? strings.tableLogged : strings.tableToday}
          </th>
        </tr>
      </thead>
      <tbody>
        <WarmupRows row={row} hasLast={hasLast} />
        {Array.from({ length: lines }, (_, i) => {
          const goal = row.goals[i];
          const did = row.did?.[i];
          return (
            <tr
              key={i}
              aria-current={active === i ? 'step' : undefined}
              className={active === i ? c.current : undefined}
            >
              <td className={`${c.cell} ${c.number}`}>{i + 1}</td>
              {hasLast && (
                <td className={`${c.cell} ${c.number} ${c.muted}`}>
                  {showSet(row.previous[i] ?? '', units)}
                  <SetNoteText note={row.previousNotes?.sets[i]} />
                </td>
              )}
              <td className={`${c.cell} ${c.number}`}>
                {did ? (
                  <>
                    <LoggedSet index={i} text={showSet(did, units)} onEdit={startEdit} />
                    {goal && (
                      <Caption1 className={c.note}>
                        {strings.target({ load: showLoad(goal.load, units), reps: goal.reps })}
                      </Caption1>
                    )}
                  </>
                ) : (
                  <>
                    {goal && `${showLoad(goal.load, units)} × ${goal.reps}`}
                    {goal?.note && <Caption1 className={c.note}>{goal.note}</Caption1>}
                  </>
                )}
                <SetNoteText note={row.notes?.sets[i]} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
