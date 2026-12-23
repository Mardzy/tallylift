import * as React from 'react';

interface Entry {
  id: string;
  href: string;
  close: () => void;
}

const MARK = 'tallyliftOverlay';

/** Open overlays, the last one on top: Back closes that one. */
const stack: Entry[] = [];
let ignoredPops = 0;
let listening = false;
let counter = 0;

const markOf = (): unknown => {
  const state: unknown = history.state;
  return state && typeof state === 'object' ? (state as Record<string, unknown>)[MARK] : undefined;
};

function onPopState() {
  if (ignoredPops > 0) {
    ignoredPops -= 1;
    return;
  }
  // The history entry is already gone, so the overlay is only closed, never asked to step back again.
  stack.pop()?.close();
}

function add(close: () => void): Entry {
  const entry = { id: `overlay-${(counter += 1)}`, href: location.href, close };
  const state: unknown = history.state;
  history.pushState({ ...(state && typeof state === 'object' ? state : {}), [MARK]: entry.id }, '');
  stack.push(entry);
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPopState);
  }
  return entry;
}

function drop(entry: Entry) {
  const at = stack.indexOf(entry);
  if (at < 0) return;
  stack.splice(at, 1);
  // Only undo our own entry: if the page moved on (a link inside the overlay), going back would undo that move.
  if (markOf() === entry.id && location.href === entry.href) {
    ignoredPops += 1;
    history.back();
  }
}

/**
 * Makes the system Back (Android's button, the browser's Back) close an overlay instead of leaving the page.
 * While `active`, the overlay owns one history entry: Back removes it and calls `onClose`; closing the overlay
 * another way removes the entry again. Overlays stacked on each other close one at a time, top first.
 */
export function useBackToClose(active: boolean, onClose: () => void) {
  const closeRef = React.useRef(onClose);
  React.useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  const entry = React.useRef<Entry | null>(null);
  const release = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    if (!active) return;
    if (release.current !== null) {
      // React's StrictMode runs the effect twice in development: keep the entry it just let go of.
      clearTimeout(release.current);
      release.current = null;
    } else {
      entry.current = add(() => closeRef.current());
    }
    return () => {
      release.current = setTimeout(() => {
        release.current = null;
        if (entry.current) drop(entry.current);
        entry.current = null;
      }, 0);
    };
  }, [active]);
}
