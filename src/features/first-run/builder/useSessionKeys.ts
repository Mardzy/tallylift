import * as React from 'react';

interface Keys {
  ids: number[];
  next: number;
}

const fresh = (length: number, from = 0): Keys => ({
  ids: Array.from({ length }, (_, i) => from + i),
  next: from + length,
});

/**
 * A stable key for each session of the plan, so an editor stays with its session when one is added, copied or
 * removed, and keeps its focus while the name is typed (the name is not a key: it changes with every letter).
 */
export function useSessionKeys(length: number) {
  const [keys, setKeys] = React.useState(() => fresh(length));
  let ids = keys.ids;
  if (ids.length !== length) {
    // The plan was rebuilt (the names changed on the step before): start again.
    const again = fresh(length, keys.next);
    ids = again.ids;
    setKeys(again);
  }
  const append = React.useCallback(() => setKeys(k => ({ ids: [...k.ids, k.next], next: k.next + 1 })), []);
  const insertAfter = React.useCallback(
    (index: number) =>
      setKeys(k => ({ ids: [...k.ids.slice(0, index + 1), k.next, ...k.ids.slice(index + 1)], next: k.next + 1 })),
    [],
  );
  const removeAt = React.useCallback(
    (index: number) => setKeys(k => ({ ...k, ids: k.ids.filter((_, i) => i !== index) })),
    [],
  );
  return { ids, append, insertAfter, removeAt };
}
