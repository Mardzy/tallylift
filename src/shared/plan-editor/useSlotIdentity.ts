import * as React from 'react';
import { move, removeAt } from './planEdit';
import { freshIds, withAdded } from './slotIds';

/**
 * What belongs to a slot rather than to its place in the list: a stable id (so a move doesn't remount the row and
 * lose focus), the reps text typed into it, and the focus to give back after a move.
 */
export function useSlotIdentity(length: number) {
  const [slotIds, setSlotIds] = React.useState(() => freshIds(length));
  /** Typed reps by slot id, so a bad entry stays with its own row through moves and removes. */
  const [repsText, setRepsText] = React.useState<Record<number, string>>({});
  /** After a move: the slot to put focus back on, and the way it went. */
  const [focus, setFocus] = React.useState<{ id: number; by: -1 | 1 } | null>(null);
  let ids = slotIds.ids;
  if (ids.length !== length) {
    // The caller swapped the session for another: start again.
    const fresh = freshIds(length, slotIds.next);
    ids = fresh.ids;
    setSlotIds(fresh);
    setRepsText({});
  }
  const addId = React.useCallback(() => setSlotIds(withAdded), []);
  const moveId = React.useCallback(
    (index: number, by: -1 | 1) => {
      const id = ids[index];
      if (id === undefined) return;
      setSlotIds(s => ({ ...s, ids: move(s.ids, index, by) }));
      setFocus({ id, by });
    },
    [ids],
  );
  const removeId = React.useCallback((index: number) => setSlotIds(s => ({ ...s, ids: removeAt(s.ids, index) })), []);
  const setDraft = React.useCallback(
    (index: number, text: string) => {
      const id = ids[index];
      if (id !== undefined) setRepsText(t => ({ ...t, [id]: text }));
    },
    [ids],
  );
  const draft = React.useCallback(
    (index: number): string | undefined => {
      const id = ids[index];
      return id === undefined ? undefined : repsText[id];
    },
    [ids, repsText],
  );
  const clearFocus = React.useCallback(() => setFocus(null), []);
  return { ids, addId, moveId, removeId, setDraft, draft, focus, clearFocus };
}
