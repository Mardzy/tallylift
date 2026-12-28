import * as React from 'react';
import type { DataFs } from '../../../lib/store/fs-store';
import type { ExportResult } from '../../data/save-export';
import { restoreStrings, useRestoreBackupState, type RestoreBackupState } from '../../shared/restore';
import { setSettings, useSettings, type Settings } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';

/** What the state hook needs from the app. */
export interface SettingsOptions {
  /** The data folder, or "(browser demo, in memory)". */
  dir: string;
  /** The folder is the bundled sample data. */
  sampleData: boolean;
  /** Forget the data folder and go back to the welcome screen. */
  changeFolder: () => void;
  /** Put the sample files back. */
  resetSampleData: () => Promise<void>;
  /** Zip the data folder and let the person save it: what was saved, or null when they cancelled. */
  exportData: () => Promise<ExportResult | null>;
  /** The data folder's files, to restore a backup into. */
  restoreTarget: () => DataFs;
  /** A backup was written into the data folder. */
  restored: () => Promise<void>;
}

/** The three things Settings asks about before doing them. */
export type SettingsAsk = 'folder' | 'reset' | 'stop';

export interface SettingsState extends Settings {
  dir: string;
  sampleData: boolean;
  /** What the person is being asked to confirm, or null. */
  pending: SettingsAsk | null;
  /** A reset that did not work, as a sentence. */
  failure: string | null;
  /** The files the last export left out, as a sentence, or null. */
  exportNote: string | null;
  /** An export is running: the row is off until it ends. */
  exporting: boolean;
  setTheme: (theme: Settings['theme']) => void;
  setUnits: (units: Settings['units']) => void;
  /** A Switch's onChange. */
  setLeftHanded: (event: unknown, data: { checked: boolean }) => void;
  setWarmups: (event: unknown, data: { checked: boolean }) => void;
  askFolder: () => void;
  askReset: () => void;
  askStop: () => void;
  startExport: () => void;
  cancel: () => void;
  confirm: () => void;
  repo: string | null;
  /** Restore from a backup: the picker and its question. */
  restore: RestoreBackupState;
}

/** Theme, units and left-handed mode (saved on the device), and the data folder actions, each behind a confirm. */
export function useSettingsState({
  dir,
  sampleData,
  changeFolder,
  resetSampleData,
  exportData,
  restoreTarget,
  restored,
}: SettingsOptions): SettingsState {
  const settings = useSettings();
  const [pending, setPending] = React.useState<SettingsAsk | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [exportNote, setExportNote] = React.useState<string | null>(null);
  const [exporting, setExporting] = React.useState(false);

  // A ref, not the state: a second click before React re-renders must still see the export running.
  const exportRunning = React.useRef(false);

  const startExport = React.useCallback(async () => {
    if (exportRunning.current) {
      return;
    }
    exportRunning.current = true;
    setExporting(true);
    setFailure(null);
    setExportNote(null);
    try {
      const result = await exportData();
      if (result) {
        showToast(strings.settings.exported({ name: result.name }));
        if (result.skipped.length > 0) {
          setExportNote(strings.settings.exportSkipped({ files: result.skipped.map(file => file.path).join(', ') }));
        }
      }
    } catch (error) {
      setFailure(strings.settings.exportFailed({ message: error instanceof Error ? error.message : String(error) }));
    } finally {
      exportRunning.current = false;
      setExporting(false);
    }
  }, [exportData]);

  const confirm = React.useCallback(async () => {
    const what = pending;
    setPending(null);
    setFailure(null);
    if (what === 'folder' || what === 'stop') {
      changeFolder();
    } else if (what === 'reset') {
      try {
        await resetSampleData();
        showToast(strings.settings.resetSampleDone);
      } catch (error) {
        setFailure(strings.settings.resetFailed({ message: error instanceof Error ? error.message : String(error) }));
      }
    }
  }, [pending, changeFolder, resetSampleData]);

  const onRestored = React.useCallback(async () => {
    await restored();
    showToast(restoreStrings.done);
  }, [restored]);
  const restore = useRestoreBackupState({ open: restoreTarget, onRestored });

  return {
    ...settings,
    // A synced folder is named `github:owner/repo@branch`.
    repo: dir.startsWith('github:') ? dir.slice('github:'.length) : null,
    restore,
    dir,
    sampleData,
    pending,
    failure,
    exportNote,
    exporting,
    setTheme: theme => setSettings({ theme }),
    setUnits: units => setSettings({ units }),
    setLeftHanded: (_, data) => setSettings({ leftHanded: data.checked }),
    setWarmups: (_, data) => setSettings({ warmups: data.checked }),
    askFolder: () => setPending('folder'),
    askReset: () => setPending('reset'),
    askStop: () => setPending('stop'),
    startExport: () => void startExport(),
    cancel: () => setPending(null),
    confirm: () => void confirm(),
  };
}
