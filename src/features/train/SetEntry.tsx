import * as React from 'react';
import { Body1Strong, Caption1 } from '@fluentui/react-components';
import { loadStep, showLoad } from '../../../lib/units';
import { ActionRow, Button } from '../../ui';
import { EntryField } from './EntryField';
import { formatRest } from './restTimer';
import { strings } from './strings';
import { useSetEntryState } from './useSetEntryState';
import { useSetEntryStyles } from './useSetEntryStyles.styles';
import { useRevealOpened } from './useRevealOpened';
import { useTrainContext } from './TrainContext';

/** The entry for the next set (or the one being edited): weight and reps prefilled from the target, and Log set. */
export function SetEntry({ className }: { className?: string }) {
  const classes = useSetEntryStyles({ className });
  const mirrored = useTrainContext(s => s.mirrored);
  const row = useTrainContext(s => s.train.row);
  const saveError = useTrainContext(s => s.train.saveError);
  const restSeconds = useTrainContext(s => s.train.rest.seconds);
  const e = useSetEntryState();
  // After a set is logged the entry is remounted for the next one: keep its Log button on screen (#766).
  const ref = useRevealOpened<HTMLDivElement>(`${row?.id}-${e.n}`, restSeconds !== null && !e.updating);
  // The entry that replaces a just-saved one puts focus on its Log button, once it can take it (#768).
  const logRef = React.useRef<HTMLButtonElement>(null);
  const settled = !e.busy && !e.hold && e.valid;
  const { focusLog, consumeFocus } = e;
  React.useEffect(() => {
    if (!focusLog || !settled) return;
    logRef.current?.focus();
    consumeFocus();
  }, [focusLog, settled, consumeFocus]);
  if (!row) return null;
  const goal = row.goals[e.n - 1];
  const heading = e.updating
    ? strings.editing(e.n)
    : goal
      ? strings.setTarget({ n: e.n, load: showLoad(goal.load, e.units), reps: goal.reps })
      : strings.extraSet(e.n);
  const disabled = !e.valid || e.busy || e.hold;
  return (
    <div ref={ref} className={classes.root}>
      <div className={classes.heading}>
        <Body1Strong>{heading}</Body1Strong>
        {restSeconds !== null && !e.updating && (
          <Body1Strong className={classes.rest}>{strings.rest(formatRest(restSeconds))}</Body1Strong>
        )}
      </div>
      <EntryField
        label={strings.weight(e.units)}
        value={e.load}
        onChange={e.setLoad}
        step={loadStep(e.units)}
        inputMode="decimal"
        decreaseLabel={strings.weightLess(e.units)}
        increaseLabel={strings.weightMore(e.units)}
        mirrored={mirrored}
      />
      <EntryField
        label={strings.reps}
        value={e.reps}
        onChange={e.setReps}
        step={1}
        inputMode="numeric"
        decreaseLabel={strings.repsLess}
        increaseLabel={strings.repsMore}
        mirrored={mirrored}
        onEnter={e.onEnter}
      />
      {!e.valid && <Caption1>{strings.badEntry}</Caption1>}
      {saveError && (
        <Body1Strong as="p" role="alert" className={classes.error}>
          {strings.notSaved(saveError)}
        </Body1Strong>
      )}
      <ActionRow
        mirrored={mirrored}
        primary={
          <Button ref={logRef} appearance="primary" disabled={disabled} onClick={e.onSubmit}>
            {e.busy ? strings.saving : e.updating ? strings.updateSet(e.n) : strings.logSet(e.n)}
          </Button>
        }
        secondary={
          e.updating && (
            <>
              <Button onClick={e.cancel}>{strings.cancel}</Button>
              <Button disabled={e.busy || e.hold} onClick={e.onDelete}>
                {strings.deleteSet}
              </Button>
            </>
          )
        }
      />
    </div>
  );
}
