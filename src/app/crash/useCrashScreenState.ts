import { isTauri } from '@tauri-apps/api/core';
import * as React from 'react';
import { APP_VERSION } from '../../shared/version';
import { buildDiagnostics } from './buildDiagnostics';

/** Where "Report a problem" goes. */
export const ISSUES_URL = 'https://github.com/Mardzy/tallylift/issues/new';

export type CopyStatus = 'idle' | 'copied' | 'failed';

export interface CrashScreenState {
  diagnostics: string;
  copyStatus: CopyStatus;
  copy: () => void;
  reload: () => void;
}

/** The crash screen's diagnostics text, the copy and reload actions, and whether the last copy worked. */
export function useCrashScreenState(error: Error): CrashScreenState {
  const [copyStatus, setCopyStatus] = React.useState<CopyStatus>('idle');
  const diagnostics = React.useMemo(
    () =>
      buildDiagnostics({
        version: APP_VERSION,
        platform: `${isTauri() ? 'app' : 'web'}, ${navigator.platform || 'unknown'}`,
        route: window.location.hash || '#/',
        error,
      }),
    [error],
  );

  const copy = React.useCallback(() => {
    navigator.clipboard.writeText(diagnostics).then(
      () => setCopyStatus('copied'),
      () => setCopyStatus('failed'),
    );
  }, [diagnostics]);

  const reload = React.useCallback(() => window.location.reload(), []);

  return { diagnostics, copyStatus, copy, reload };
}
