import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { CancelLink } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { DateField } from './DateField';
import { useEditProfileContext } from './EditProfileContext';
import { GoalsField } from './GoalsField';
import { HeightField } from './HeightField';
import { strings } from './strings';
import { useWatch } from 'react-hook-form';
import { useEditProfileStyles } from './useEditProfileStyles.styles';

/** The three fields, the age note and Cancel and Save. */
export function EditProfileForm({ back }: { back: string }) {
  const control = useEditProfileContext(s => s.control);
  const submit = useEditProfileContext(s => s.submit);
  const pick = useEditProfileContext(s => s.pickBirthDate);
  const ageNote = useEditProfileContext(s => s.ageNote);
  const failure = useEditProfileContext(s => s.failure);
  const saving = useEditProfileContext(s => s.saving);
  const mirrored = useEditProfileContext(s => s.mirrored);
  const birthDate = useWatch({ control, name: 'birthDate' });
  const classes = useEditProfileStyles({});
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <DateField
        control={control}
        name="birthDate"
        label={strings.edit.birthDate}
        value={birthDate}
        onPick={pick}
        pickLabel={strings.edit.pickDate}
      />
      {ageNote && <Body1>{ageNote}</Body1>}
      <HeightField />
      <GoalsField control={control} />
      {failure && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={<CancelLink href={back}>{strings.edit.cancel}</CancelLink>}
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {strings.edit.save}
          </Button>
        }
      />
    </form>
  );
}
