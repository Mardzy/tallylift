import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { DropdownField, TextField } from '../../../shared/forms';
import { ActionRow, Button } from '../../../ui';
import { slotStrings as strings } from '../strings';
import { NotesField } from './NotesField';
import { useSlotFormContext } from './SlotFormContext';
import { useSlotFormStyles } from './useSlotFormStyles.styles';

/** The exercise, sets, RPE and notes, with Cancel and Save (or Add). */
export function SlotForm() {
  const control = useSlotFormContext(s => s.control);
  const submit = useSlotFormContext(s => s.submit);
  const options = useSlotFormContext(s => s.options);
  const failure = useSlotFormContext(s => s.failure);
  const saving = useSlotFormContext(s => s.saving);
  const adding = useSlotFormContext(s => s.adding);
  const parent = useSlotFormContext(s => s.parent);
  const mirrored = useSlotFormContext(s => s.mirrored);
  const classes = useSlotFormStyles({});
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <DropdownField control={control} name="exercise" label={strings.exercise} options={options} />
      <TextField control={control} name="sets" label={strings.sets} placeholder={strings.setsPlaceholder} />
      <TextField control={control} name="rpe" label={strings.rpe} />
      <NotesField control={control} />
      {failure && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={parent}>
            {strings.cancel}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {adding ? strings.add : strings.save}
          </Button>
        }
      />
    </form>
  );
}
