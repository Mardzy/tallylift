import * as React from 'react';

/** An open overlay. Its history entry is not its own: entries are anonymous layers, as many as there are overlays. */
interface Entry {
  close: () => void;
}

const MARK = 'tallyliftOverlay';
const EPOCH = 'tallyliftOverlayEpoch';
/** Gives up waiting for the popstate of an undo that never came. */
const UNDO_TIMEOUT_MS = 500;

/** Open overlays, the last one on top: Back closes that one. */
const stack: Entry[] = [];
/**
 * Layers pushed before the page moved on (a link inside an overlay) stay in history. Each run of layers carries the epoch
 * it was pushed in, and leaving the page starts a new epoch, so such a left-behind layer never counts as ours.
 */
let epoch = Date.now();
/** How many history entries we pushed on top of the page and that are still there. Each carries its depth as MARK. */
let depth = 0;
/** The page the entries were pushed on. A move to another page leaves them behind. */
let baseHref = '';
/** Set while a `history.go` of ours is in flight, so its popstate is not taken for a Back. */
let undoing = false;
/** Moves waiting for the undo in flight to land: they must not be pushed onto a layer that is about to go. */
let afterUndo: (() => void)[] = [];
let undoTimer: ReturnType<typeof setTimeout> | null = null;
let reconcileTimer: ReturnType<typeof setTimeout> | null = null;
let listening = false;

const markOf = (): number => {
  const state: unknown = history.state;
  if (!state || typeof state !== 'object') return 0;
  const { [MARK]: mark, [EPOCH]: owner } = state as Record<string, unknown>;
  return typeof mark === 'number' && owner === epoch ? mark : 0;
};

/** The entry we are on is one of ours, on the page we pushed them on. */
const onOurEntry = () => depth > 0 && markOf() === depth && location.href === baseHref;

const abandon = () => {
  epoch += 1;
  // The page moved on (a link inside an overlay, or a Back past the base): the entries stay behind in history.
  depth = 0;
  stack.length = 0;
};

function undo(count: number) {
  undoing = true;
  if (undoTimer !== null) clearTimeout(undoTimer);
  undoTimer = setTimeout(finishUndo, UNDO_TIMEOUT_MS);
  history.go(-count);
}

/** Pushes the layers of overlays that opened while an undo was still in flight: pushing earlier would be undone. */
function pushMissing() {
  while (depth < stack.length) {
    if (depth === 0) {
      baseHref = location.href;
      epoch += 1; // each run of layers has its own epoch: a closed run that Forward brings back is not ours
    }
    depth += 1;
    const state: unknown = history.state;
    history.pushState({ ...(state && typeof state === 'object' ? state : {}), [MARK]: depth, [EPOCH]: epoch }, '');
  }
}

function finishUndo() {
  undoing = false;
  if (undoTimer !== null) clearTimeout(undoTimer);
  undoTimer = null;
  pushMissing();
  if (depth > stack.length) scheduleReconcile();
  const waiting = afterUndo;
  afterUndo = [];
  for (const go of waiting) go();
}

function onPopState() {
  if (undoing) {
    finishUndo();
    return;
  }
  // Without layers there is nothing to do. A layer left behind (Back from a page reached through a link inside an
  // overlay, or Forward onto a closed one) is the page as it was: it is not skipped, because the unsaved-changes
  // guard may be undoing a move at the same moment.
  if (depth === 0) return;
  if (location.href !== baseHref) {
    abandon();
    return;
  }
  const mark = markOf();
  if (mark >= depth) return;
  // The layers above `mark` are gone from history. Close the overlays that owned them, top first.
  depth = mark;
  while (stack.length > depth) stack.pop()?.close();
}

function scheduleReconcile() {
  reconcileTimer ??= setTimeout(reconcile, 0);
}

/** Removes the layers no overlay owns any more, once, after every overlay that closes in this task has said so. */
function reconcile() {
  reconcileTimer = null;
  if (undoing) return; // finishUndo looks again
  const extra = depth - stack.length;
  if (extra <= 0) return;
  if (!onOurEntry()) {
    abandon();
    return;
  }
  depth = stack.length;
  undo(extra);
}

/**
 * Makes a move to another page from inside an overlay (a link in a menu, a screen that ends with a save) without
 * leaving the overlay's layer in history, which would cost one dead Back press on the page it leads to. The layers are
 * given up, history steps back over them, and then `go` runs. Without a layer to give up, `go` runs at once. Every layer
 * that is held goes (a dialog over a step holds two), and the overlays that owned them are not told: `go` must move on, or those overlays stay open without
 * a layer. Moves queued while one is on its way run in order, so the last target wins.
 */
export function leaveOverlay(go: () => void) {
  if (undoing) {
    // Looked at again once the undo landed: layers may still be held then, or have been pushed since.
    afterUndo.push(() => leaveOverlay(go));
    return;
  }
  if (depth === 0 || !onOurEntry()) {
    go();
    return;
  }
  // Every layer goes, not only the top one: a dialog over a step holds two, and the page left must not keep either.
  const held = depth;
  stack.length = 0;
  depth = 0;
  afterUndo.push(go);
  undo(held);
}

/**
 * For a link inside an overlay: a plain click follows it through `leaveOverlay`. A click with a modifier or a button
 * other than the main one (new tab, new window) is left to the browser.
 */
export function followFromOverlay(e: React.MouseEvent, go: () => void) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  leaveOverlay(go);
}

function add(close: () => void): Entry {
  if (depth > 0 && !undoing && !onOurEntry()) abandon();
  const entry = { close };
  stack.push(entry);
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPopState);
  }
  // While an undo is in flight the layer is pushed once it lands (pushMissing).
  if (!undoing) pushMissing();
  return entry;
}

function release(entry: Entry) {
  const at = stack.indexOf(entry);
  if (at >= 0) stack.splice(at, 1);
  scheduleReconcile();
}

/**
 * Makes the system Back (Android's button, the browser's Back) close an overlay instead of leaving the page.
 * While `active`, the overlay owns one layer of history on top of the page: Back removes the top layer and closes the
 * overlay that is on top. Closing an overlay another way removes a layer again, so overlays that close together or
 * hand over to each other leave nothing behind. A link followed from inside an overlay leaves its layer in history, so
 * Back from the new page returns to the old one first (one extra press, on purpose: see `onPopState`).
 * A step-by-step screen passes the step as `layer`: the overlay holds one layer at a time, replaced on each step, so Back
 * goes one step at a time. Use `leaveOverlay` to move to another page from inside an overlay.
 */
export function useBackToClose(active: boolean, onClose: () => void, layer: string | number = 0) {
  const closeRef = React.useRef(onClose);
  React.useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  const entry = React.useRef<Entry | null>(null);
  const pending = React.useRef<{ timer: ReturnType<typeof setTimeout>; layer: string | number } | null>(null);
  // A layout effect: the layer is there in the same commit that shows the overlay, so a Back right after it appears works.
  React.useLayoutEffect(() => {
    if (!active) return;
    if (pending.current?.layer === layer) {
      // React's StrictMode runs the effect twice in development: keep the entry it just let go of.
      clearTimeout(pending.current.timer);
      pending.current = null;
    } else {
      entry.current = add(() => closeRef.current());
    }
    return () => {
      const owned = entry.current;
      const mine: { timer: ReturnType<typeof setTimeout>; layer: string | number } = {
        layer,
        timer: setTimeout(() => {
          if (pending.current === mine) pending.current = null;
          if (owned) release(owned);
          if (entry.current === owned) entry.current = null;
        }, 0),
      };
      pending.current = mine;
    };
  }, [active, layer]);
}
