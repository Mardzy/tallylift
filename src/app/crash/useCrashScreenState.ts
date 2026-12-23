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
  /** Put on the heading: focus moves there when the crash screen appears. */
  headingRef: React.RefObject<HTMLHeadingElement | null>;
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
    // The Clipboard API is missing outside secure contexts and in some WebViews, and may throw at once or reject.
    try {
      navigator.clipboard.writeText(diagnostics).then(
        () => setCopyStatus('copied'),
        () => setCopyStatus('failed'),
      );
    } catch {
      setCopyStatus('failed');
    }
  }, [diagnostics]);

  const headingRef = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => headingRef.current?.focus(), []);

  const reload = React.useCallback(() => window.location.reload(), []);

  return { diagnostics, copyStatus, copy, reload, headingRef };
}
