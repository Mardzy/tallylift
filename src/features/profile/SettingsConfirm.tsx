import { RestoreBackupDialog } from '../../shared/restore';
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

/** Asks before the data folder is changed, the sample data reset or left, or a backup restored. */
export function SettingsConfirm() {
  const pending = useSettingsContext(s => s.pending);
  const mirrored = useSettingsContext(s => s.leftHanded);
  const cancel = useSettingsContext(s => s.cancel);
  const confirm = useSettingsContext(s => s.confirm);
  const restore = useSettingsContext(s => s.restore);
  const repo = useSettingsContext(s => s.repo);
  const sampleData = useSettingsContext(s => s.sampleData);
  const ask = ASKS[pending ?? 'folder'];
  return (
    <>
      <RestoreBackupDialog restore={restore} repo={repo} sample={sampleData} mirrored={mirrored} />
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
    </>
  );
}
