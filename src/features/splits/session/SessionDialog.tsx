import * as React from 'react';
import { ConfirmDialog } from '../../../ui';
import { sessionStrings as strings } from '../strings';
import { useSessionContext } from './SessionContext';

/** The question before a session is deleted. */
export function SessionDialog() {
  const asking = useSessionContext(s => s.asking);
  const name = useSessionContext(s => s.session?.name ?? '');
  const mirrored = useSessionContext(s => s.mirrored);
  const cancel = useSessionContext(s => s.cancelDelete);
  const deleteSession = useSessionContext(s => s.deleteSession);
  const confirm = React.useCallback(() => void deleteSession(), [deleteSession]);
  return (
    <ConfirmDialog
      open={asking}
      title={strings.deleteTitle({ name })}
      text={strings.deleteText}
      cancelLabel={strings.cancel}
      confirmLabel={strings.delete}
      danger
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
