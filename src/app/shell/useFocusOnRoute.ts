import * as React from 'react';
import { lastMoveWasTraversal } from '../../shared/forms/historyGuard';

const WAIT_MS = 3000;

const isEditable = (el: Element | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/** Puts keyboard focus on the screen's h1 so a screen reader announces it (WCAG 2.4.3). Gives up when the h1 never comes. */
export function focusHeading(root: ParentNode = document): boolean {
  const heading = root.querySelector<HTMLElement>('h1');
  if (!heading) return false;
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  return true;
}

/**
 * After an in-app navigation (a tab or a link) focus moves to the new screen's h1. Not on the first load, nor on Back and
 * Forward (the browser restores its own place), nor while the person is typing in a field. A screen draws its heading
 * after its data loads, so this waits for the h1 to appear.
 */
export function useFocusOnRoute(route: string) {
  const previous = React.useRef<string | null>(null);

  React.useEffect(() => {
    const from = previous.current;
    previous.current = route;
    if (from === null || from === route || lastMoveWasTraversal()) return;
    if (isEditable(document.activeElement)) return;
    if (focusHeading()) return;
    const observer = new MutationObserver(() => {
      if (isEditable(document.activeElement) || focusHeading()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(() => observer.disconnect(), WAIT_MS);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [route]);
}
