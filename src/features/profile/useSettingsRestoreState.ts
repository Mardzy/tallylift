import * as React from 'react';
import type { BackupFile } from '../../../lib/import-zip';
import type { DataFs } from '../../../lib/store/fs-store';
import { replaceSample } from '../../data/sample';
import { restoreStrings, useRestoreBackupState } from '../../shared/restore';
import { showToast } from '../../toast';
import type { SettingsOptions } from './useSettingsState';

/** The backup replaces the sample data whole, also what was tried out in it. */
const replaceAll = (fs: DataFs, files: BackupFile[]) => replaceSample(fs, files, true);

/** Restore from a backup, as Settings does it. */
export function useSettingsRestoreState({
  sampleData,
  restoreTarget,
  restored,
}: Pick<SettingsOptions, 'sampleData' | 'restoreTarget' | 'restored'>) {
  const onRestored = React.useCallback(async () => {
    await restored();
    showToast(restoreStrings.done);
  }, [restored]);
  return useRestoreBackupState({ open: restoreTarget, onRestored, replaceSample: sampleData ? replaceAll : undefined });
}
