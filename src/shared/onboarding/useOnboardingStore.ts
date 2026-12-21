// Where the first-run flow left off: which kind of start, whether the first set is logged, and whether the profile
// card was dismissed. Saved on the device; read by Train, More and first run through this store.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { legacyJsonStorage } from '../storage/legacyJsonStorage';

export interface OnboardingState {
  /** "wizard" or "empty", set by the first-run flow. Never set for sample data. */
  firstRun: string | null;
  firstSetDone: boolean;
  profileCardOff: boolean;
}
export const ONBOARDING_KEY = 'tallylift.onboarding';
/** Before zustand each flag had its own key; they are read once, then removed. */
const OLD = {
  firstRun: 'tallylift.firstRun',
  firstSetDone: 'tallylift.firstSetDone',
  profileCardOff: 'tallylift.profileCardOff',
};

export function toOnboarding(saved: unknown): OnboardingState {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  return {
    firstRun: typeof s.firstRun === 'string' ? s.firstRun : null,
    firstSetDone: s.firstSetDone === true || s.firstSetDone === '1',
    profileCardOff: s.profileCardOff === true || s.profileCardOff === '1',
  };
}
function readOld(): Record<string, string | null> | undefined {
  const old = Object.fromEntries(Object.entries(OLD).map(([k, key]) => [k, localStorage.getItem(key)]));
  return Object.values(old).some(v => v !== null) ? old : undefined;
}
const removeOld = () => Object.values(OLD).forEach(key => localStorage.removeItem(key));

export const useOnboardingStore = create<OnboardingState>()(
  persist(() => toOnboarding(null), {
    name: ONBOARDING_KEY,
    version: 1,
    storage: legacyJsonStorage<OnboardingState>({ readOld, afterWrite: removeOld }),
    // Version 0 is the three separate keys saved before zustand.
    migrate: saved => toOnboarding(saved),
    merge: (saved, current) => ({ ...current, ...toOnboarding(saved) }),
  }),
);

/** Set by the first-run flow ("wizard" or "empty"); null for sample data. */
export function setFirstRun(kind: string | null): void {
  useOnboardingStore.setState({ firstRun: kind });
}

/** Call after every saved set. */
export function markSetLogged(): void {
  const { firstRun, firstSetDone } = useOnboardingStore.getState();
  if (firstRun && !firstSetDone) useOnboardingStore.setState({ firstSetDone: true });
}
