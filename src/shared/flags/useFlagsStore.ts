import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { FLAGS, type FlagName } from './flags';

export const FLAGS_KEY = 'tallylift.flags';

/** Per-device overrides; a flag with no override uses its default. */
export interface FlagsState {
  overrides: Partial<Record<FlagName, boolean>>;
}

/** Only known flags with a boolean value survive a load, so a removed flag's override is dropped. */
export function toOverrides(saved: unknown): FlagsState['overrides'] {
  const o = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(o).filter(([k, v]) => k in FLAGS && typeof v === 'boolean'));
}

export const useFlagsStore = create<FlagsState>()(
  persist(() => ({ overrides: {} }), {
    name: FLAGS_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    merge: (saved, current) => ({
      ...current,
      overrides: toOverrides((saved as { overrides?: unknown } | null)?.overrides),
    }),
  }),
);

export const flagValue = (name: FlagName, overrides: FlagsState['overrides']): boolean =>
  overrides[name] ?? FLAGS[name].default;

/** Whether a flag is on right now, outside React (route resolution). */
export function isFlagOn(name: FlagName): boolean {
  return flagValue(name, useFlagsStore.getState().overrides);
}

/** Whether a flag is on; re-renders when it changes. */
export function useFlag(name: FlagName): boolean {
  return useFlagsStore(s => flagValue(name, s.overrides));
}

/** Turn a flag on or off on this device; null goes back to its default. */
export function setFlag(name: FlagName, on: boolean | null): void {
  useFlagsStore.setState(s => {
    const overrides = { ...s.overrides };
    if (on === null) delete overrides[name];
    else overrides[name] = on;
    return { overrides };
  });
}
