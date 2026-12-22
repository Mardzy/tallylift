import { ConfirmDialog } from '../../ui';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import type { SettingsAsk } from './useSettingsState';

const text = strings.settings;
const ASKS: Record<SettingsAsk, { title: string; text: string; confirm: string }> = {
  folder: { title: text.changeFolderTitle, text: text.changeFolderText, confirm: text.changeFolder },
  reset: { title: text.resetSampleTitle, text: text.resetSampleText, confirm: text.resetSample },
  stop: { title: text.stopSampleTitle, text: text.stopSampleText, confirm: text.stopSample },
};

/** Asks before the data folder is changed, the sample data reset or left. */
export function SettingsConfirm() {
  const pending = useSettingsContext(s => s.pending);
  const mirrored = useSettingsContext(s => s.leftHanded);
  const cancel = useSettingsContext(s => s.cancel);
  const confirm = useSettingsContext(s => s.confirm);
  const ask = ASKS[pending ?? 'folder'];
  return (
    <ConfirmDialog
      open={pending !== null}
      title={ask.title}
      text={ask.text}
      cancelLabel={text.cancel}
      confirmLabel={ask.confirm}
      danger={pending !== 'folder'}
      mirrored={mirrored}
      onCancel={cancel}
      onConfirm={confirm}
    />
  );
}
