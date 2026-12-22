import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { useWatch } from 'react-hook-form';
import { NumberField } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { DateField } from './DateField';
import { strings } from './strings';
import { useWeightFormStyles } from './useWeightFormStyles.styles';
import { useWeightFormContext } from './WeightFormContext';

/** The date and weight fields, a failed save, and Cancel and the save button. */
export function WeightForm({ back }: { back: string }) {
  const control = useWeightFormContext(s => s.control);
  const submit = useWeightFormContext(s => s.submit);
  const pick = useWeightFormContext(s => s.pickDate);
  const label = useWeightFormContext(s => s.weightLabel);
  const limits = useWeightFormContext(s => s.weightLimits);
  const editing = useWeightFormContext(s => s.editing);
  const failure = useWeightFormContext(s => s.failure);
  const saving = useWeightFormContext(s => s.saving);
  const mirrored = useWeightFormContext(s => s.mirrored);
  const date = useWatch({ control, name: 'date' });
  const classes = useWeightFormStyles({});
  const { weightForm } = strings;
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <DateField
        control={control}
        name="date"
        label={weightForm.date}
        value={date}
        onPick={pick}
        pickLabel={weightForm.pickDate}
      />
      <NumberField control={control} name="weight" label={label} unit={limits.unit} messageParams={limits} />
      {failure && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={back}>
            {weightForm.cancel}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {editing ? weightForm.save : weightForm.add}
          </Button>
        }
      />
    </form>
  );
}
