import { Body1Strong, Caption1 } from '@fluentui/react-components';
import { loadStep } from '../../../lib/units';
import { UnusualEntryDialog } from '../../shared/unusual-entry';
import { ActionRow, Button } from '../../ui';
import { EntryField } from './EntryField';
import { strings } from './strings';
import { useRevealOpened } from './useRevealOpened';
import { useSetEntryStyles } from './useSetEntryStyles.styles';
import { useTrainContext } from './TrainContext';
import { useWarmupEntryState } from './useWarmupEntryState';

/** The entry for a warm-up set, in place of the working set's while it is open (#971). */
export function WarmupEntry({ at, className }: { at: number | 'new'; className?: string }) {
  const classes = useSetEntryStyles({ className });
  const mirrored = useTrainContext(s => s.mirrored);
  const saveError = useTrainContext(s => s.train.saveError);
  const e = useWarmupEntryState(at);
  const ref = useRevealOpened<HTMLDivElement>(`warmup-${at}`, true);
  return (
    <div ref={ref} className={classes.root}>
      <div className={classes.heading}>
        <Body1Strong>{at === 'new' ? strings.warmupNew : strings.warmupEditing(at + 1)}</Body1Strong>
        <Caption1>{strings.warmupHint}</Caption1>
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
      {e.wrong && <Caption1>{strings.badEntry}</Caption1>}
      {saveError && (
        <Body1Strong as="p" role="alert" className={classes.error}>
          {strings.notSaved(saveError)}
        </Body1Strong>
      )}
      <ActionRow
        mirrored={mirrored}
        primary={
          <Button appearance="primary" disabled={e.disabled} onClick={e.onSubmit}>
            {e.busy ? strings.saving : at === 'new' ? strings.warmupLog : strings.warmupUpdate}
          </Button>
        }
        secondary={
          <>
            <Button onClick={e.cancel}>{strings.cancel}</Button>
            {at !== 'new' && (
              <Button disabled={e.held} onClick={e.onDelete}>
                {strings.warmupDelete}
              </Button>
            )}
          </>
        }
      />
      <UnusualEntryDialog confirm={e.unusual} mirrored={mirrored} />
    </div>
  );
}
