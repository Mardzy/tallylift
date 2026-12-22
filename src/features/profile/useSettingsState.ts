import * as React from 'react';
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
  setTheme: (theme: Settings['theme']) => void;
  setUnits: (units: Settings['units']) => void;
  /** A Switch's onChange. */
  setLeftHanded: (event: unknown, data: { checked: boolean }) => void;
  askFolder: () => void;
  askReset: () => void;
  askStop: () => void;
  cancel: () => void;
  confirm: () => void;
}

/** Theme, units and left-handed mode (saved on the device), and the data folder actions, each behind a confirm. */
export function useSettingsState({ dir, sampleData, changeFolder, resetSampleData }: SettingsOptions): SettingsState {
  const settings = useSettings();
  const [pending, setPending] = React.useState<SettingsAsk | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);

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

  return {
    ...settings,
    dir,
    sampleData,
    pending,
    failure,
    setTheme: theme => setSettings({ theme }),
    setUnits: units => setSettings({ units }),
    setLeftHanded: (_, data) => setSettings({ leftHanded: data.checked }),
    askFolder: () => setPending('folder'),
    askReset: () => setPending('reset'),
    askStop: () => setPending('stop'),
    cancel: () => setPending(null),
    confirm: () => void confirm(),
  };
}
