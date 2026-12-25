import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { CancelLink } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { useExerciseFormContext } from './exerciseFormContext';
import { ExerciseFormFields } from './ExerciseFormFields';
import { strings } from './strings';
import { useExerciseFormStyles } from './useExerciseFormStyles.styles';

/** The fields, the save failure, and Cancel and Save. */
export function ExerciseFormView() {
  const submit = useExerciseFormContext(s => s.submit);
  const parent = useExerciseFormContext(s => s.parent);
  const adding = useExerciseFormContext(s => s.adding);
  const failure = useExerciseFormContext(s => s.failure);
  const saving = useExerciseFormContext(s => s.saving);
  const mirrored = useExerciseFormContext(s => s.mirrored);
  const classes = useExerciseFormStyles({});
  const text = strings.form;
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <ExerciseFormFields />
      {failure && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={<CancelLink href={parent}>{text.cancel}</CancelLink>}
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {saving ? text.saving : adding ? text.add : text.save}
          </Button>
        }
      />
    </form>
  );
}
