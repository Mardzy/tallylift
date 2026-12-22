import { ConfirmDialog } from '../../ui';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';

/** Asks before an exercise leaves the session. */
export function RemoveSlotConfirm() {
  const removing = useSessionEditorContext(s => s.removing);
  const exercise = useSessionEditorContext(s => s.removingExercise);
  const mirrored = useSessionEditorContext(s => s.mirrored);
  const confirmRemove = useSessionEditorContext(s => s.confirmRemove);
  const cancelRemove = useSessionEditorContext(s => s.cancelRemove);
  return (
    <ConfirmDialog
      danger
      open={removing !== null}
      title={strings.removeTitle({ exercise })}
      text={strings.removeText}
      cancelLabel={strings.removeCancel}
      confirmLabel={strings.removeConfirm}
      onConfirm={confirmRemove}
      onCancel={cancelRemove}
      mirrored={mirrored}
    />
  );
}
