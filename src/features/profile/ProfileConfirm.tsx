import { formatDate } from '../../../lib/dates';
import { ConfirmDialog } from '../../ui';
import { useProfileContext } from './ProfileContext';
import { strings } from './strings';

/** Asks before an entry is deleted. */
export function ProfileConfirm() {
  const pending = useProfileContext(s => s.pending);
  const mirrored = useProfileContext(s => s.mirrored);
  const cancel = useProfileContext(s => s.cancelDelete);
  const confirm = useProfileContext(s => s.confirmDelete);
  const text = pending?.kind === 'measurement' ? strings.measurements : strings.weight;
  const label = pending ? formatDate(pending.date) : '';
  return (
    <ConfirmDialog
      open={pending !== null}
      title={text.confirmTitle({ date: label })}
      text={text.confirmText}
      cancelLabel={strings.confirmCancel}
      confirmLabel={strings.confirmDelete}
      danger
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
