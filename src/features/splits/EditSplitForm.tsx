import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { RotationEditor } from '../../shared/plan-editor';
import { TextField } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { DescriptionField } from './DescriptionField';
import { SessionOrder } from './SessionOrder';
import { strings } from './strings';
import { PARENT } from './useEditSplitState';
import { useEditSplitContext } from './EditSplitContext';
import { useEditSplitStyles } from './useEditSplitStyles.styles';

/** The name, the description, the rotation and the session order, with Cancel and Save. */
export function EditSplitForm() {
  const control = useEditSplitContext(s => s.control);
  const submit = useEditSplitContext(s => s.submit);
  const failure = useEditSplitContext(s => s.failure);
  const saving = useEditSplitContext(s => s.saving);
  const mirrored = useEditSplitContext(s => s.mirrored);
  const rotation = useEditSplitContext(s => s.rotation);
  const order = useEditSplitContext(s => s.order);
  const setRotation = useEditSplitContext(s => s.setRotation);
  const classes = useEditSplitStyles({});
  return (
    <form onSubmit={submit} noValidate className={classes.root}>
      <TextField control={control} name="name" label={strings.edit.name} />
      <DescriptionField control={control} />
      <RotationEditor rotation={rotation} onChange={setRotation} sessionNames={order} mirrored={mirrored} />
      <SessionOrder />
      {failure && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button as="a" href={PARENT}>
            {strings.edit.cancel}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={saving}>
            {strings.edit.save}
          </Button>
        }
      />
    </form>
  );
}
