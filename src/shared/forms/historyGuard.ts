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
/** The hash of every entry we have seen, by index: what Back would land on. A link drops the entries it leaves ahead. */
let visited: Record<number, string> = {};
/** `history.length` at the last move: a link adds an entry, a `location.replace` doesn't. */
let length = 0;
/** At this many entries a browser drops the oldest on a push, so the length no longer tells a link from a replace. */
const HISTORY_CAP = 50;
/** A `history.back()` of `stepBackTo` is in flight: a second Cancel press must not step back again. */
let stepping = false;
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

function onHashChange(event: HashChangeEvent) {
  const stamped = indexOf();
  stepping = false;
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
  hash = location.hash;
  if (stamped === null && history.length === length && length < HISTORY_CAP) {
    // A `location.replace`: the entry took the place of the one we were on, so the numbering stays.
    stamp(index);
  } else if (stamped === null) {
    stamp(index + 1);
    // At the cap the oldest entry fell off and the length can't say what this move was: forget what is behind.
    const keep = length >= HISTORY_CAP ? -1 : index;
    visited = Object.fromEntries(Object.entries(visited).filter(([key]) => Number(key) < keep));
  } else {
    index = stamped;
  }
  length = history.length;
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
  length = history.length;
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

/**
 * Leaves a form like Back does: when the entry before this one is `parent`, steps back to it, so the form is gone from
 * history and the next system Back never reopens it. Returns false when it can't tell (a deep link, a reload, another
 * entry before), and the caller follows the link instead.
 */
export function stepBackTo(parent: string): boolean {
  if (!tracking || index < 1 || visited[index - 1] !== parent) {
    return false;
  }
  if (!stepping) {
    stepping = true;
    // Gives up waiting if no move ever comes (nothing to step back to).
    setTimeout(() => (stepping = false), STEP_TIMEOUT_MS);
    history.back();
  }
  return true;
}
