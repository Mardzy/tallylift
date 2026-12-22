import { ConfirmDialog } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** Asks before the draft is thrown away. */
export function DiscardDialog() {
  const open = useBuilderContext(s => s.discarding);
  const mirrored = useBuilderContext(s => s.mirrored);
  const cancel = useBuilderContext(s => s.cancelDiscard);
  const discard = useBuilderContext(s => s.discard);
  return (
    <ConfirmDialog
      open={open}
      title={strings.discardTitle}
      text={strings.discardText}
      cancelLabel={strings.cancel}
      confirmLabel={strings.discardConfirm}
      danger
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={discard}
    />
  );
}
