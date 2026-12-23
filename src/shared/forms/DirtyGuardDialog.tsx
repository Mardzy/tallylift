import { ConfirmDialog } from '../../ui';
import { formStrings } from './strings';
import type { DirtyGuard } from './useDirtyGuard';

/** The question a changed form asks before it is left. Pass it what `useDirtyGuard` returned. */
export function DirtyGuardDialog({ guard, mirrored = false }: { guard: DirtyGuard; mirrored?: boolean }) {
  return (
    <ConfirmDialog
      open={guard.prompting}
      title={formStrings.discardTitle}
      text={formStrings.discardText}
      cancelLabel={formStrings.keepEditing}
      confirmLabel={formStrings.discard}
      danger
      closeOnBack={false}
      mirrored={mirrored}
      onCancel={guard.stay}
      onConfirm={guard.leave}
    />
  );
}
