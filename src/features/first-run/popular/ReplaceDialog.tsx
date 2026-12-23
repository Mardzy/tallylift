import { ConfirmDialog } from '../../../ui';
import { usePopularContext } from './PopularContext';
import { popularStrings as strings } from './strings';

/** Asks before an example replaces the split being built. */
export function ReplaceDialog() {
  const open = usePopularContext(s => s.replacing);
  const mirrored = usePopularContext(s => s.mirrored);
  const cancel = usePopularContext(s => s.cancel);
  const confirm = usePopularContext(s => s.confirm);
  return (
    <ConfirmDialog
      open={open}
      title={strings.replaceTitle}
      text={strings.replaceText}
      cancelLabel={strings.cancel}
      confirmLabel={strings.replaceConfirm}
      danger
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
