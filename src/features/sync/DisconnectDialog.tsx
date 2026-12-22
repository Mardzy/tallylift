import { ConfirmDialog } from '../../ui';
import { strings } from './strings';
import { useSyncContext } from './SyncContext';

/** Asks before the token is removed, and says what stays on this device. */
export function DisconnectDialog() {
  const open = useSyncContext(s => s.confirming);
  const pending = useSyncContext(s => s.pending);
  const cancel = useSyncContext(s => s.cancelDisconnect);
  const confirm = useSyncContext(s => s.confirmDisconnect);
  const mirrored = useSyncContext(s => s.mirrored);
  return (
    <ConfirmDialog
      open={open}
      title={strings.confirm.title}
      text={pending > 0 ? strings.confirm.waiting(pending) : strings.confirm.clean}
      cancelLabel={strings.confirm.cancel}
      confirmLabel={strings.confirm.confirm}
      onCancel={cancel}
      onConfirm={confirm}
      danger
      mirrored={mirrored}
    />
  );
}
