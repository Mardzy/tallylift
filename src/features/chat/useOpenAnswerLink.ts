import * as React from 'react';
import { breakpointMedium, useMediaQuery } from '../../ui';
import { chatStore } from './useChatStore';

/** Long enough for the route to render after the hash changes. */
const SETTLE_MS = 100;

/** Moves focus to the opened screen's heading, so a keyboard or screen-reader user lands there. */
function focusHeading() {
  const heading = document.querySelector<HTMLElement>('h1');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus();
}

/**
 * Opens a route an answer links to. Under 600 px the sheet covers the screen, so it closes first and focus goes to the
 * opened screen's heading, not back to the button that opened the sheet; with a side panel the panel stays open and
 * focus stays where it was. Back from there goes up as usual.
 */
export function useOpenAnswerLink(): (hash: string) => void {
  const sheet = !useMediaQuery(`(min-width: ${breakpointMedium})`);
  return React.useCallback(
    (hash: string) => {
      if (sheet) {
        // Closing gives focus back to the opener, which belongs to the screen being left.
        chatStore.setState({ opener: null });
        chatStore.getState().close();
      }
      location.hash = hash;
      if (sheet) setTimeout(focusHeading, SETTLE_MS);
    },
    [sheet],
  );
}
