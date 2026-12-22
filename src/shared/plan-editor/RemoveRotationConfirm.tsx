import { ConfirmDialog } from '../../ui';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';

/** Asks before an entry leaves the rotation. */
export function RemoveRotationConfirm() {
  const removing = useRotationEditorContext(s => s.removing);
  const name = useRotationEditorContext(s => s.removingName);
  const mirrored = useRotationEditorContext(s => s.mirrored);
  const confirmRemove = useRotationEditorContext(s => s.confirmRemove);
  const cancelRemove = useRotationEditorContext(s => s.cancelRemove);
  return (
    <ConfirmDialog
      danger
      open={removing !== null}
      title={strings.rotationRemoveTitle({ name })}
      text={strings.rotationRemoveText}
      cancelLabel={strings.removeCancel}
      confirmLabel={strings.removeConfirm}
      onConfirm={confirmRemove}
      onCancel={cancelRemove}
      mirrored={mirrored}
    />
  );
}
