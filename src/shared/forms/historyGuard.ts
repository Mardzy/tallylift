// Framework-free on purpose: no imports, erasable TypeScript only, so a browser test can load this very file.

/** A move away from the guarded page that was undone, and the way to make it after all. */
export interface BlockedMove {
  proceed: () => void;
}

const KEY = 'tallyliftHistoryIndex';

let tracking = false;
let index = 0;
let hash = '';
let blocker: ((move: BlockedMove) => void) | null = null;
let reverting = false;
/** Hands the undone move to its blocker, once the undo has landed. */
let report: (() => void) | null = null;
let bypass = false;
let traversal = false;
/** The hash of every entry we have seen, by index: what Back would land on. A link drops the entries it leaves ahead. */
let visited: Record<number, string> = {};
/** Set by `replaceRoute` for the hashchange of its own replace, which keeps the numbering instead of adding an entry. */
let replacing = false;
let stepping = false;
let stepTimer: ReturnType<typeof setTimeout> | null = null;
const STEP_TIMEOUT_MS = 500;

const indexOf = (): number | null => {
  const state: unknown = history.state;
  const value = state && typeof state === 'object' ? (state as Record<string, unknown>)[KEY] : undefined;
  return typeof value === 'number' ? value : null;
};

const stamp = (value: number) => {
  const state: unknown = history.state;
  history.replaceState({ ...(state && typeof state === 'object' ? state : {}), [KEY]: value }, '');
  index = value;
};

/** Whether the current entry is one `useBackToClose` pushed for an overlay. */
const inOverlayLayer = () => {
  const state: unknown = history.state;
  const depth = state && typeof state === 'object' ? (state as Record<string, unknown>).tallyliftOverlay : undefined;
  return typeof depth === 'number' && depth > 0;
};

function onHashChange(event: HashChangeEvent) {
  const stamped = indexOf();
  stepping = false;
  if (stepTimer !== null) clearTimeout(stepTimer);
  if (reverting && location.hash === hash) {
    reverting = false;
    event.stopImmediatePropagation();
    const deliver = report;
    report = null;
    deliver?.();
    return;
  }
  if (blocker && !bypass) {
    // A move to an entry we stamped is a traversal (Back, Forward); an unstamped one was just pushed by a link.
    const delta = stamped === null ? null : stamped - index;
    const target = location.hash;
    event.stopImmediatePropagation();
    reverting = true;
    // A task later, so the move that fired this event has finished before it is undone.
    setTimeout(() => (delta === null ? history.back() : history.go(-delta)), 0);
    const asked = blocker;
    const move: BlockedMove = {
      proceed: () => {
        bypass = true;
        // A dialog's Back layer cuts off the entries ahead, so only a step backwards can still be traversed.
        if (delta !== null && delta < 0) {
          history.go(delta);
        } else {
          location.hash = target;
        }
      },
    };
    // Asked once the undo has landed: whatever the answer adds to history then goes on the guarded page.
    report = () => {
      if (blocker === asked) asked(move);
    };
    return;
  }
  bypass = false;
  traversal = stamped !== null;
  hash = location.hash;
  if (stamped === null && replacing) {
    // Our own replace: the entry took the place of the one we were on, so the numbering stays.
    replacing = false;
    stamp(index);
  } else if (stamped === null) {
    stamp(index + 1);
    visited = Object.fromEntries(Object.entries(visited).filter(([key]) => Number(key) < index));
  } else {
    index = stamped;
  }
  visited[index] = hash;
}

/**
 * Starts numbering history entries, so a Back can be told from a link. Call once, early, before the first move
 * that needs it: an entry visited before this runs can't be told from a link. Safe to call again.
 */
export function trackHistory() {
  if (tracking) {
    return;
  }
  tracking = true;
  hash = location.hash;
  const stamped = indexOf();
  if (stamped === null) {
    stamp(0);
  } else {
    index = stamped;
  }
  visited[index] = hash;
  window.addEventListener('hashchange', onHashChange, true);
}

/**
 * While set, a move to another hash route is undone with history navigation (the entries stay as they were) and
 * `onBlocked` then gets the move. The undone move never reaches other `hashchange` listeners, so a router doesn't follow it.
 * Returns the function that lifts the block.
 */
export function blockNavigation(onBlocked: (move: BlockedMove) => void): () => void {
  trackHistory();
  blocker = onBlocked;
  return () => {
    if (blocker === onBlocked) {
      blocker = null;
      bypass = false;
    }
  };
}

/** Goes to a hash route without asking: for leaving right after a save. */
export function navigateUnguarded(target: string) {
  bypass = blocker !== null && target !== location.hash;
  location.hash = target;
}

/** The last hash move was Back or Forward to an entry already visited, not a link: a screen may restore its position. */
export function lastMoveWasTraversal(): boolean {
  return traversal;
}

/**
 * Leaves a form like Back does: when the entry before this one is `parent`, steps back to it, so the form is gone from
 * history and the next system Back never reopens it. Returns false when it can't tell (a deep link, a reload, another
 * entry before), and the caller follows the link instead.
 */
export function stepBackTo(parent: string): boolean {
  // An open sheet or panel holds its own entry on top of this one: stepping back would only close it.
  if (inOverlayLayer() || !tracking || index < 1 || visited[index - 1] !== parent) {
    return false;
  }
  if (!stepping) {
    stepping = true;
    if (stepTimer !== null) clearTimeout(stepTimer);
    // Gives up waiting if no move ever comes (nothing to step back to).
    stepTimer = setTimeout(() => (stepping = false), STEP_TIMEOUT_MS);
    history.back();
  }
  return true;
}

/**
 * Replaces the current entry with a hash route, and keeps the numbering right. Use it instead of `location.replace`:
 * the length of the history can't tell a replace from a link, so the guard has to be told.
 */
export function replaceRoute(target: string) {
  replacing = tracking && target !== location.hash;
  location.replace(target);
}

/**
 * Rewrites the current entry's address in place, without a move: no `hashchange`, so no screen reloads, and Back still
 * knows what it would land on.
 */
export function rewriteRoute(target: string) {
  history.replaceState(history.state, '', target);
  if (!tracking) return;
  hash = location.hash;
  visited[index] = hash;
}
