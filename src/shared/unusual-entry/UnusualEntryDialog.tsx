import { ConfirmDialog } from '../../ui';
import { unusualStrings } from './strings';
import type { UnusualConfirm } from './useUnusualConfirm';

/** The question asked before a very high weight or rep count is saved. Pass it what `useUnusualConfirm` returned. */
export function UnusualEntryDialog({ confirm, mirrored = false }: { confirm: UnusualConfirm; mirrored?: boolean }) {
  return (
    <ConfirmDialog
      open={confirm.asking}
      title={unusualStrings.title}
      text={unusualStrings.text({ kind: confirm.kind, set: confirm.set })}
      cancelLabel={unusualStrings.cancel}
      confirmLabel={unusualStrings.confirm}
      mirrored={mirrored}
      onCancel={confirm.cancel}
      onConfirm={confirm.confirm}
    />
  );
}
