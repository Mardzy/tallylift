import { Body1 } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { UpcomingMoveForm } from './UpcomingMoveForm';
import { UpcomingRow } from './UpcomingRow';
import { useMovePlanState } from './useMovePlanState';
import { useRemovePlanState } from './useRemovePlanState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** The plans ahead, oldest first, each with Change day (#576). */
export function UpcomingSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'upcoming');
  const { upcoming, store, split, units, closeSheet, onSheetChange, reset, mirrored } = useTrainScreenContext(s => s);
  const move = useMovePlanState({ open, store, info: split, units, onDone: reset });
  const { remove } = useRemovePlanState({ store, info: split, units, onClose: closeSheet, onDone: reset });
  const { plan, start, cancel, save } = move;
  return (
    <Sheet
      open={open}
      onOpenChange={onSheetChange}
      title={plan ? strings.moveTitle : strings.upcomingTitle}
      mirrored={mirrored}
      actions={
        plan
          ? {
              primary: (
                <Button appearance="primary" disabled={move.busy} onClick={save}>
                  {strings.moveSave}
                </Button>
              ),
              secondary: <Button onClick={cancel}>{strings.moveBack}</Button>,
            }
          : { primary: <Button onClick={closeSheet}>{strings.close}</Button> }
      }
    >
      {plan ? (
        <UpcomingMoveForm move={move} />
      ) : (
        <>
          <Body1 className={c.muted}>{strings.upcomingText}</Body1>
          <ul className={c.upcomingList} aria-label={strings.upcomingTitle}>
            {upcoming.map(p => (
              <UpcomingRow key={p.date} plan={p} onChange={start} onRemove={remove} />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
