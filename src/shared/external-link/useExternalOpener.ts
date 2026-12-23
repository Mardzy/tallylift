import { isTauri } from '@tauri-apps/api/core';
import * as React from 'react';
import { showToast } from '../../toast';
import { openExternal } from './openExternal';
import { externalLinkStrings } from './strings';

export interface ExternalOpener {
  /** For a button or row: opens the page, and says so in a toast if it can't. */
  open: () => void;
  /** For an `<a href target="_blank">`: in the app opens the system browser; in a browser lets the link do it. */
  onLinkClick: (event: React.MouseEvent) => void;
}

/** The one way a component opens a page outside the app. */
export function useExternalOpener(url: string): ExternalOpener {
  const open = React.useCallback(() => {
    openExternal(url).catch(() => showToast(externalLinkStrings.openFailed));
  }, [url]);
  const onLinkClick = React.useCallback(
    (event: React.MouseEvent) => {
      if (!isTauri()) return;
      event.preventDefault();
      open();
    },
    [open],
  );
  return { open, onLinkClick };
}
