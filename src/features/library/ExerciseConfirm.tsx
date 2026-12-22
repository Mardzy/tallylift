import { ConfirmDialog } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';

/** Asks before an exercise is archived or deleted. */
export function ExerciseConfirm() {
  const confirming = useExerciseDetailContext(s => s.confirming);
  const name = useExerciseDetailContext(s => s.exercise?.name ?? '');
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const cancel = useExerciseDetailContext(s => s.cancelConfirm);
  const confirm = useExerciseDetailContext(s => s.confirm);
  const text = strings.detail;
  const deleting = confirming === 'delete';
  return (
    <ConfirmDialog
      open={confirming !== null}
      title={deleting ? text.confirmTitle(name) : text.archiveTitle(name)}
      text={deleting ? text.confirmText : text.archiveText}
      cancelLabel={text.confirmCancel}
      confirmLabel={deleting ? text.delete : text.archive}
      danger={deleting}
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
