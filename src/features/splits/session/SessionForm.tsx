import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { TextField } from '../../../shared/forms';
import { ActionRow, Button } from '../../../ui';
import { DescriptionField } from '../DescriptionField';
import { sessionStrings as strings } from '../strings';
import { useSessionFormContext } from './SessionFormContext';
import { useSessionStyles } from './useSessionStyles.styles';

/** The name and description, with Cancel and Save (or Add). */
export function SessionForm() {
  const control = useSessionFormContext(s => s.control);
  const submit = useSessionFormContext(s => s.submit);
  const failure = useSessionFormContext(s => s.failure);
  const saving = useSessionFormContext(s => s.saving);
  const adding = useSessionFormContext(s => s.adding);
  const parent = useSessionFormContext(s => s.parent);
  const mirrored = useSessionFormContext(s => s.mirrored);
  const classes = useSessionStyles({});
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <TextField control={control} name="name" label={strings.form.name} />
      <DescriptionField control={control} />
      {failure && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={parent}>
            {strings.form.cancel}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {adding ? strings.form.add : strings.form.save}
          </Button>
        }
      />
    </form>
  );
}
