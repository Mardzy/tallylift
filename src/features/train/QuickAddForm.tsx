import { Body1, Caption1, Field, Input, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { loadStep } from '../../../lib/units';
import { CancelLink } from '../../shared/forms';
import { UnusualEntryDialog } from '../../shared/unusual-entry';
import { ActionRow, Button } from '../../ui';
import { EntryField } from './EntryField';
import { useQuickAddContext } from './QuickAddContext';
import { QuickAddExercise } from './QuickAddExercise';
import { strings } from './strings';
import { useQuickAddStyles } from './useQuickAddStyles.styles';

/** The day and exercise, the weight and reps, a failed save, and Cancel and Save set. */
export function QuickAddForm() {
  const day = useQuickAddContext(s => s.day);
  const onDay = useQuickAddContext(s => s.onDay);
  const dayError = useQuickAddContext(s => s.dayError);
  const today = useQuickAddContext(s => s.today);
  const load = useQuickAddContext(s => s.load);
  const setLoad = useQuickAddContext(s => s.setLoad);
  const reps = useQuickAddContext(s => s.reps);
  const setReps = useQuickAddContext(s => s.setReps);
  const units = useQuickAddContext(s => s.units);
  const valid = useQuickAddContext(s => s.valid);
  const showHint = useQuickAddContext(s => s.showHint);
  const showZeroReps = useQuickAddContext(s => s.showZeroReps);
  const busy = useQuickAddContext(s => s.busy);
  const cooling = useQuickAddContext(s => s.cooling);
  const error = useQuickAddContext(s => s.error);
  const mirrored = useQuickAddContext(s => s.mirrored);
  const back = useQuickAddContext(s => s.back);
  const onSave = useQuickAddContext(s => s.onSave);
  const unusual = useQuickAddContext(s => s.unusual);
  const classes = useQuickAddStyles({});
  const { quickAdd } = strings;
  return (
    <div className={classes.root}>
      <Body1>{quickAdd.intro}</Body1>
      <Field label={quickAdd.day} {...(dayError && { validationState: 'error' as const, validationMessage: dayError })}>
        <Input type="date" max={today} value={day} onChange={onDay} />
      </Field>
      <QuickAddExercise />
      <EntryField
        label={strings.weight(units)}
        value={load}
        onChange={setLoad}
        step={loadStep(units)}
        inputMode="decimal"
        decreaseLabel={strings.weightLess(units)}
        increaseLabel={strings.weightMore(units)}
        mirrored={mirrored}
      />
      <EntryField
        label={strings.reps}
        error={showZeroReps ? strings.repsAtLeastOne : undefined}
        value={reps}
        onChange={setReps}
        step={1}
        inputMode="numeric"
        decreaseLabel={strings.repsLess}
        increaseLabel={strings.repsMore}
        mirrored={mirrored}
      />
      {showHint && <Caption1>{strings.badEntry}</Caption1>}
      {error && (
        <MessageBar intent="error">
          <MessageBarBody role="alert">{error}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={<CancelLink href={back}>{quickAdd.cancel}</CancelLink>}
        primary={
          <Button appearance="primary" disabled={!valid || busy || cooling} onClick={onSave}>
            {busy ? quickAdd.saving : quickAdd.save}
          </Button>
        }
      />
      <UnusualEntryDialog confirm={unusual} mirrored={mirrored} />
    </div>
  );
}
