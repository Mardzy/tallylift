import { ConfirmDialog } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** Asks before a split replaces the one Train follows now. */
export function StartConfirmDialog() {
  const open = useBuilderContext(s => s.finish.asking);
  const mirrored = useBuilderContext(s => s.mirrored);
  const cancel = useBuilderContext(s => s.finish.cancel);
  const confirm = useBuilderContext(s => s.finish.confirm);
  return (
    <ConfirmDialog
      open={open}
      title={strings.startNewTitle}
      text={strings.startNewText}
      cancelLabel={strings.cancel}
      confirmLabel={strings.startNewConfirm}
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
