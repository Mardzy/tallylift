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
let bypass = false;
let traversal = false;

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

function onHashChange(event: HashChangeEvent) {
  const stamped = indexOf();
  if (reverting && location.hash === hash) {
    reverting = false;
    event.stopImmediatePropagation();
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
    blocker({
      proceed: () => {
        bypass = true;
        if (delta === null) {
          location.hash = target;
        } else {
          history.go(delta);
        }
      },
    });
    return;
  }
  bypass = false;
  traversal = stamped !== null;
  hash = location.hash;
  if (stamped === null) {
    stamp(index + 1);
  } else {
    index = stamped;
  }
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
  window.addEventListener('hashchange', onHashChange, true);
}

/**
 * While set, a move to another hash route is undone with history navigation (the entries stay as they were) and
 * `onBlocked` gets the move. The undone move never reaches other `hashchange` listeners, so a router doesn't follow it.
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
