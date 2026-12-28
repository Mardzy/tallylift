import * as React from 'react';
import { useBackToClose } from '../../ui/useBackToClose';
import type { BackupFile } from '../../../lib/import-zip';
import type { DataFs } from '../../../lib/store/fs-store';
import { replaceSample } from '../../data/sample';
import { recordDisclaimerAck } from '../../shared/disclaimer';
import { useRestoreBackupState } from '../../shared/restore';
import { useSettingsStore } from '../../shared/settings';
import useDarkMode from '../../useDarkMode';
import { COACH } from './coach';
import type { FirstRunProps } from './types';

/** An earlier "Try with sample data" may have left files here: the ones nobody changed make way for a backup. */
const replaceUnchanged = (fs: DataFs, files: BackupFile[]) => replaceSample(fs, files, false);

export type FirstRunScreen = 'welcome' | 'start' | 'github';

/** What the welcome screens remember: which one is showing, and why the last choice failed. */
export function useFirstRunScreenState(props: FirstRunProps) {
  const { canPickFolder, onSample, onFolder, onStart, renderGitHub, restoreTarget, onRestored } = props;
  const restore = useRestoreBackupState({ open: restoreTarget, onRestored, replaceSample: replaceUnchanged });
  const [screen, setScreen] = React.useState<FirstRunScreen>('welcome');
  const [error, setError] = React.useState<string | null>(null);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const dark = useDarkMode();
  const run = React.useCallback((action: () => Promise<void>) => {
    setError(null);
    action().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  const getStarted = React.useCallback(() => {
    recordDisclaimerAck();
    setScreen('start');
  }, []);
  const toWelcome = React.useCallback(() => {
    setError(null);
    setScreen('welcome');
  }, []);
  const toStart = React.useCallback(() => setScreen('start'), []);
  const toGitHub = React.useCallback(() => setScreen('github'), []);
  const build = React.useCallback(() => run(() => onStart({ '.coach.json': COACH('me') }, 'wizard')), [run, onStart]);
  const startEmpty = React.useCallback(
    () => run(() => onStart({ '.coach.json': COACH('me') }, 'empty')),
    [run, onStart],
  );
  const trySample = React.useCallback(() => run(onSample), [run, onSample]);
  const pickFolder = React.useCallback(() => run(onFolder), [run, onFolder]);
  // Android's Back goes one screen back, like the on-screen Back, instead of closing the app.
  const backOne = React.useCallback(() => {
    if (screen === 'github') toStart();
    else toWelcome();
  }, [screen, toStart, toWelcome]);
  useBackToClose(screen !== 'welcome', backOne, screen);
  const github = React.useMemo(() => renderGitHub(toStart), [renderGitHub, toStart]);
  return {
    screen,
    error,
    mirrored,
    dark,
    canPickFolder: canPickFolder && !/android/i.test(navigator.userAgent),
    github,
    getStarted,
    toWelcome,
    toGitHub,
    build,
    startEmpty,
    trySample,
    pickFolder,
    restore,
  };
}

export type FirstRunScreenState = ReturnType<typeof useFirstRunScreenState>;
