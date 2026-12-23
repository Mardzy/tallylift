import * as React from 'react';

/** An open overlay. Its history entry is not its own: entries are anonymous layers, as many as there are overlays. */
interface Entry {
  close: () => void;
}

const MARK = 'tallyliftOverlay';
/** Gives up waiting for the popstate of an undo that never came. */
const UNDO_TIMEOUT_MS = 500;

/** Open overlays, the last one on top: Back closes that one. */
const stack: Entry[] = [];
/** How many history entries we pushed on top of the page and that are still there. Each carries its depth as MARK. */
let depth = 0;
/** The page the entries were pushed on. A move to another page leaves them behind. */
let baseHref = '';
/** Set while a `history.go` of ours is in flight, so its popstate is not taken for a Back. */
let undoing = false;
let reconcileTimer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

const markOf = (): number => {
  const state: unknown = history.state;
  const value = state && typeof state === 'object' ? (state as Record<string, unknown>)[MARK] : undefined;
  return typeof value === 'number' ? value : 0;
};

/** The entry we are on is one of ours, on the page we pushed them on. */
const onOurEntry = () => depth > 0 && markOf() === depth && location.href === baseHref;

const abandon = () => {
  // The page moved on (a link inside an overlay, or a Back past the base): the entries stay behind in history.
  depth = 0;
  stack.length = 0;
};

function undo(count: number) {
  undoing = true;
  setTimeout(() => (undoing = false), UNDO_TIMEOUT_MS);
  history.go(-count);
}

function onPopState() {
  if (undoing) {
    undoing = false;
    return;
  }
  if (depth === 0) {
    // A layer left behind (Forward onto a closed overlay, or Back from a page reached through a link in one): skip it.
    if (markOf() > 0) undo(markOf());
    return;
  }
  if (location.href !== baseHref) {
    abandon();
    return;
  }
  const mark = markOf();
  if (mark > depth) {
    // Forward onto a layer that was already closed: nothing to show, so step back over it.
    undo(mark - depth);
    return;
  }
  // The layers above `mark` are gone from history. Close the overlays that owned them, top first.
  depth = mark;
  while (stack.length > depth) stack.pop()?.close();
}

/** Removes the layers no overlay owns any more, once, after every overlay that closes in this task has said so. */
function reconcile() {
  reconcileTimer = null;
  const extra = depth - stack.length;
  if (extra <= 0) return;
  if (!onOurEntry()) {
    abandon();
    return;
  }
  depth = stack.length;
  undo(extra);
}

function add(close: () => void): Entry {
  if (depth > 0 && !onOurEntry()) abandon();
  if (depth === 0) baseHref = location.href;
  depth += 1;
  const state: unknown = history.state;
  history.pushState({ ...(state && typeof state === 'object' ? state : {}), [MARK]: depth }, '');
  const entry = { close };
  stack.push(entry);
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPopState);
  }
  return entry;
}

function release(entry: Entry) {
  const at = stack.indexOf(entry);
  if (at >= 0) stack.splice(at, 1);
  reconcileTimer ??= setTimeout(reconcile, 0);
}

/**
 * Makes the system Back (Android's button, the browser's Back) close an overlay instead of leaving the page.
 * While `active`, the overlay owns one layer of history on top of the page: Back removes the top layer and closes the
 * overlay that is on top. Closing an overlay another way removes a layer again, so overlays that close together or
 * hand over to each other leave nothing behind. A link followed from inside an overlay leaves its layer in history, so
 * Back from the new page returns to the old one first.
 */
export function useBackToClose(active: boolean, onClose: () => void) {
  const closeRef = React.useRef(onClose);
  React.useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  const entry = React.useRef<Entry | null>(null);
  const pending = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    if (!active) return;
    if (pending.current !== null) {
      // React's StrictMode runs the effect twice in development: keep the entry it just let go of.
      clearTimeout(pending.current);
      pending.current = null;
    } else {
      entry.current = add(() => closeRef.current());
    }
    return () => {
      pending.current = setTimeout(() => {
        pending.current = null;
        if (entry.current) release(entry.current);
        entry.current = null;
      }, 0);
    };
  }, [active]);
}
