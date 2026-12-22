/** A stable identity for each slot of the session, kept beside it: slots have none of their own. */
export interface SlotIds {
  ids: number[];
  next: number;
}

export const freshIds = (length: number, from = 0): SlotIds => ({
  ids: Array.from({ length }, (_, i) => from + i),
  next: from + length,
});

/** One more id at the end, for an added slot. */
export const withAdded = ({ ids, next }: SlotIds): SlotIds => ({ ids: [...ids, next], next: next + 1 });
