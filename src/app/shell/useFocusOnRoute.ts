import * as React from 'react';
import { lastMoveWasTraversal } from '../../shared/forms/historyGuard';

const WAIT_MS = 3000;

const OVERLAY = '[role="dialog"],[role="menu"],[role="listbox"],[aria-modal="true"]';
/** Where focus sits after a tap or key on the screen being left: the page itself, the nav, or the screen's own content. */
const LEAVING = 'nav,main,header,[role="navigation"]';

/** Focus is ours to move only when it is on the page, the nav or the old screen, never in a field, dialog, menu or the chat. */
function mayMoveFocus(): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return true;
  if (active.closest(OVERLAY)) return false;
  if (active instanceof HTMLElement && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) {
    return false;
  }
  return active.closest(LEAVING) !== null;
}

const visible = (el: HTMLElement) => el.checkVisibility?.() ?? true;

/** Puts keyboard focus on the screen's h1 so a screen reader announces it (WCAG 2.4.3). False while no h1 is drawn. */
export function focusHeading(root: ParentNode = document): boolean {
  const heading = [...root.querySelectorAll<HTMLElement>('h1')].find(h => visible(h) && !h.closest(OVERLAY));
  if (!heading) return false;
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  return true;
}

/**
 * After an in-app navigation (a tab or a link) focus moves to the new screen's h1. Not on the first load, nor on Back and
 * Forward (the browser restores its own place), nor when focus is in a field, dialog, menu or the chat. It stops waiting as
 * soon as the person moves focus themselves. A screen draws its heading
 * after its data loads, so this waits for the h1 to appear.
 */
export function useFocusOnRoute(route: string) {
  const previous = React.useRef<string | null>(null);

  React.useEffect(() => {
    const from = previous.current;
    previous.current = route;
    if (from === null || from === route || lastMoveWasTraversal()) return;
    if (!mayMoveFocus()) return;
    if (focusHeading()) return;
    const started = document.activeElement;
    const observer = new MutationObserver(() => {
      if (document.activeElement !== started || focusHeading()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(() => observer.disconnect(), WAIT_MS);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [route]);
}
