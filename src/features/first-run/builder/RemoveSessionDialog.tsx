import { ConfirmDialog } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** Asks before a session leaves the split. */
export function RemoveSessionDialog() {
  const removing = useBuilderContext(s => s.edit.removing);
  const mirrored = useBuilderContext(s => s.mirrored);
  const cancel = useBuilderContext(s => s.edit.cancelRemove);
  const confirm = useBuilderContext(s => s.edit.confirmRemove);
  const name = removing?.name ?? '';
  return (
    <ConfirmDialog
      open={removing !== null}
      title={strings.removeSessionTitle({ name })}
      text={strings.removeSessionText}
      cancelLabel={strings.cancel}
      confirmLabel={strings.removeSessionConfirm}
      danger
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
