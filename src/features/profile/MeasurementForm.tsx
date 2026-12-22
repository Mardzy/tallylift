import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { useWatch } from 'react-hook-form';
import { MEASURES } from '../../../lib/profile';
import { NumberField } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { DateField } from './DateField';
import { useMeasurementFormContext } from './MeasurementFormContext';
import { strings } from './strings';
import { useMeasurementFormStyles } from './useMeasurementFormStyles.styles';

/** The date, the ten optional measurement fields, a failed save, and Cancel and the save button. */
export function MeasurementForm({ back }: { back: string }) {
  const control = useMeasurementFormContext(s => s.control);
  const submit = useMeasurementFormContext(s => s.submit);
  const pick = useMeasurementFormContext(s => s.pickDate);
  const unit = useMeasurementFormContext(s => s.unit);
  const limits = useMeasurementFormContext(s => s.limits);
  const editing = useMeasurementFormContext(s => s.editing);
  const failure = useMeasurementFormContext(s => s.failure);
  const saving = useMeasurementFormContext(s => s.saving);
  const mirrored = useMeasurementFormContext(s => s.mirrored);
  const date = useWatch({ control, name: 'date' });
  const classes = useMeasurementFormStyles({});
  const { measurementForm } = strings;
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <DateField
        control={control}
        name="date"
        label={measurementForm.date}
        value={date}
        onPick={pick}
        pickLabel={measurementForm.pickDate}
      />
      <Body1>{measurementForm.optional}</Body1>
      {MEASURES.map(({ key, label }) => (
        <NumberField
          key={key}
          control={control}
          name={key}
          label={measurementForm.field({ label, unit })}
          unit={unit}
          messageParams={limits}
        />
      ))}
      {failure && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={back}>
            {measurementForm.cancel}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {editing ? measurementForm.save : measurementForm.add}
          </Button>
        }
      />
    </form>
  );
}
