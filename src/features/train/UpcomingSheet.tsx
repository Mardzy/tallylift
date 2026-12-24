import { Body1 } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { UpcomingMoveForm } from './UpcomingMoveForm';
import { UpcomingRow } from './UpcomingRow';
import { UpcomingSessionForm } from './UpcomingSessionForm';
import { useChangeSessionState } from './useChangeSessionState';
import { useMovePlanState } from './useMovePlanState';
import { useRemovePlanState } from './useRemovePlanState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** The plans ahead, oldest first, each with Change day, Change session and Remove (#576, #659). */
export function UpcomingSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'upcoming');
  const { upcoming, store, split, units, closeSheet, onSheetChange, reset, mirrored } = useTrainScreenContext(s => s);
  const move = useMovePlanState({ open, store, info: split, units, onDone: reset });
  const change = useChangeSessionState({ open, store, info: split, units, onClose: closeSheet, onDone: reset });
  const { remove } = useRemovePlanState({ store, info: split, onClose: closeSheet, onDone: reset });
  // One form at a time: Change day or Change session.
  const form = move.plan ? 'day' : change.plan ? 'session' : null;
  const cancel = form === 'session' ? change.cancel : move.cancel;
  const save = form === 'session' ? change.save : move.save;
  const busy = form === 'session' ? change.busy : move.busy;
  return (
    <Sheet
      open={open}
      onOpenChange={onSheetChange}
      title={form === 'day' ? strings.moveTitle : form === 'session' ? strings.sessionTitle : strings.upcomingTitle}
      mirrored={mirrored}
      actions={
        form
          ? {
              primary: (
                <Button appearance="primary" disabled={busy} onClick={save}>
                  {form === 'session' ? strings.sessionSave : strings.moveSave}
                </Button>
              ),
              secondary: <Button onClick={cancel}>{strings.moveBack}</Button>,
            }
          : { primary: <Button onClick={closeSheet}>{strings.close}</Button> }
      }
    >
      {form === 'day' ? (
        <UpcomingMoveForm move={move} />
      ) : form === 'session' ? (
        <UpcomingSessionForm change={change} />
      ) : (
        <>
          <Body1 className={c.muted}>{strings.upcomingText}</Body1>
          <ul className={c.upcomingList} aria-label={strings.upcomingTitle}>
            {upcoming.map(p => (
              <UpcomingRow key={p.date} plan={p} onChange={move.start} onSession={change.start} onRemove={remove} />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
