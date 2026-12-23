import * as React from 'react';
import { breakpointMedium, useMediaQuery } from '../../ui';
import { chatStore } from './useChatStore';

/**
 * Opens a route an answer links to. Under 600 px the sheet covers the screen, so it closes first; with a side panel the
 * panel stays open beside the screen. Back from there goes up as usual.
 */
export function useOpenAnswerLink(): (hash: string) => void {
  const sheet = !useMediaQuery(`(min-width: ${breakpointMedium})`);
  return React.useCallback(
    (hash: string) => {
      if (sheet) chatStore.getState().close();
      location.hash = hash;
    },
    [sheet],
  );
}
