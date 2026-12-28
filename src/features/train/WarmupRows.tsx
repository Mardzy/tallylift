import type { SessionRow } from '../../../lib/types';
import { showSet } from '../../../lib/units';
import { LoggedWarmup } from './LoggedWarmup';
import { strings } from './strings';
import { useSetTableStyles } from './useSetTableStyles.styles';
import { useTrainContext } from './TrainContext';

/** The logged warm-up sets, above the working sets and marked W (#971). Only what was logged: nothing is planned. */
export function WarmupRows({ row, hasLast }: { row: SessionRow; hasLast: boolean }) {
  const c = useSetTableStyles({});
  const units = useTrainContext(s => s.units);
  const at = useTrainContext(s => s.train.warmup);
  const start = useTrainContext(s => s.train.startWarmup);
  return (row.warmups ?? []).map((set, i) => (
    <tr key={i} aria-current={at === i ? 'step' : undefined} className={at === i ? c.current : undefined}>
      <td className={`${c.cell} ${c.number} ${c.muted}`}>
        <span role="img" aria-label={strings.warmupLabel}>
          {strings.warmupMark}
        </span>
      </td>
      {hasLast && <td className={c.cell} />}
      <td className={`${c.cell} ${c.number}`}>
        <LoggedWarmup index={i} text={showSet(set, units)} onEdit={start} />
      </td>
    </tr>
  ));
}
