import { createJSONStorage, type PersistStorage, type StorageValue } from 'zustand/middleware';

/**
 * JSON storage for a zustand `persist` store whose key used to hold the bare value (before zustand). A saved value
 * without zustand's `{ state, version }` wrapper comes back as version 0, so the store's `migrate` turns it into the
 * current state. `readOld` reads data that lived under other keys when the store's own key is empty; `afterWrite` can
 * then remove those keys.
 */
export function legacyJsonStorage<S>(
  options: { readOld?: () => unknown; afterWrite?: () => void } = {},
): PersistStorage<S> {
  const json = createJSONStorage<S>(() => localStorage);
  if (!json) throw new Error('localStorage is not available');
  return {
    getItem: name => {
      const raw = localStorage.getItem(name);
      if (raw === null) {
        const old = options.readOld?.();
        return old === undefined ? null : { state: old as S, version: 0 };
      }
      const parsed = JSON.parse(raw) as unknown;
      if (isWrapped(parsed)) return parsed as StorageValue<S>;
      return { state: parsed as S, version: 0 };
    },
    setItem: (name, value) => {
      void json.setItem(name, value);
      options.afterWrite?.();
    },
    removeItem: name => void json.removeItem(name),
  };
}

function isWrapped(v: unknown): boolean {
  return typeof v === 'object' && v !== null && 'state' in v && 'version' in v && typeof v.version === 'number';
}
