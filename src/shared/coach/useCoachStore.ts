// The AI coach's settings on this device (#127): the model, whether they have read About, and the person's own
// Anthropic API key in memory. The key is persisted in the secret store, not here (coachKey.ts, #316), and never in
// the data folder or synced. The chat (#128) reads it from here.
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { DEFAULT_MODEL, MODELS } from '../../../lib/agent/client';
import { toSpend, withSpend, type Spend } from './spend';

export type ModelId = (typeof MODELS)[number];
export const COACH_KEY = 'tallylift.coach';

export interface CoachState {
  /** The saved, checked key, or null. Held in memory; the secret store keeps it (see coachKey.ts). */
  apiKey: string | null;
  /** Whether the key has been read from the secret store yet. Memory only. */
  keyStatus: 'loading' | 'ready' | 'error';
  model: ModelId;
  /** About the AI coach was opened through Get started once, so the key form no longer sends the person there first. */
  aboutSeen: boolean;
  /** With no key, the AI coach's button is gone: the person has seen the setup offer, or removed their key. */
  buttonDismissed: boolean;
  /** Where to go after a key is checked (the screen the person started from). Memory only; null means AI coach settings. */
  returnTo: string | null;
  /** The key flow started in the chat: open it again on return. Memory only. */
  reopenChat: boolean;
  /** What the AI coach has cost on this device, an estimate (#977). Kept when the key is removed. */
  spend: Spend;
}

/** Any saved shape (or none) to valid state: a blank key counts as none, an unknown model falls back to the default. */
export function toCoachState(saved: unknown): Omit<CoachState, 'returnTo' | 'reopenChat' | 'keyStatus'> {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const key = typeof s.apiKey === 'string' ? s.apiKey.trim() : '';
  return {
    apiKey: key || null,
    model: MODELS.find(m => m === s.model) ?? DEFAULT_MODEL,
    aboutSeen: s.aboutSeen === true,
    buttonDismissed: s.buttonDismissed === true,
    spend: toSpend(s.spend),
  };
}

let legacyKept = true;
/** While an older build's key is still in localStorage, the persisted copy keeps it: saving other settings must not erase it before it has moved. */
export function keepLegacyKey(keep: boolean): void {
  legacyKept = keep;
}

const coachStorage: StateStorage = {
  getItem: name => localStorage.getItem(name),
  removeItem: name => localStorage.removeItem(name),
  setItem: (name, value) => {
    if (legacyKept) {
      const old = readState(localStorage.getItem(name));
      if (typeof old?.apiKey === 'string' && old.apiKey) {
        const next = JSON.parse(value) as { state: Record<string, unknown> };
        value = JSON.stringify({ ...next, state: { ...next.state, apiKey: old.apiKey } });
      }
    }
    localStorage.setItem(name, value);
  },
};

function readState(raw: string | null): Record<string, unknown> | undefined {
  // eslint-disable-next-line tallylift/state-in-state-hooks -- storage plumbing: a damaged saved value is the same as none
  try {
    return (JSON.parse(raw ?? 'null') as { state?: Record<string, unknown> } | null)?.state;
  } catch {
    return undefined;
  }
}

export const useCoachStore = create<CoachState>()(
  persist(
    () => ({
      ...toCoachState(null),
      keyStatus: 'loading' as CoachState['keyStatus'],
      returnTo: null as string | null,
      reopenChat: false as boolean,
    }),
    {
      name: COACH_KEY,
      version: 1,
      storage: createJSONStorage(() => coachStorage),
      partialize: ({ model, aboutSeen, buttonDismissed, spend }) => ({ model, aboutSeen, buttonDismissed, spend }),
      // The key is not read from here: an older build's copy is moved to the secret store by loadCoachKey.
      merge: (saved, current) => ({ ...current, ...toCoachState(saved), apiKey: current.apiKey }),
    },
  ),
);

export function setModel(model: ModelId): void {
  useCoachStore.setState({ model });
}

/** Count one request's cost. */
export function addSpend(usd: number, now = new Date()): void {
  useCoachStore.setState(state => ({ spend: withSpend(state.spend, usd, now) }));
}

export function markAboutSeen(): void {
  useCoachStore.setState({ aboutSeen: true });
}

/** Hide the AI coach's button until a key is added. */
export function dismissCoachButton(): void {
  useCoachStore.setState({ buttonDismissed: true });
}

/**
 * Whether the ways into the AI coach outside More show (the title bar button and Train's menu row): always with a key,
 * and without one until the person has been offered setup once.
 */
export function useCoachButtonVisible(): boolean {
  return useCoachStore(s => s.apiKey !== null || !s.buttonDismissed);
}

/** Set by the chat's "Set up the AI coach" with the hash it started from, so a checked key returns there. */
export function setReturnTo(hash: string | null, options: { reopenChat?: boolean } = {}): void {
  useCoachStore.setState({ returnTo: hash, reopenChat: options.reopenChat === true });
}

/** The key's last four characters, for "key ending x7Qa". Empty when there is none. */
export function keyEnding(key: string | null): string {
  return key ? key.slice(-4) : '';
}

/** The saved key, outside React (the chat's client). */
export function getApiKey(): string | null {
  return useCoachStore.getState().apiKey;
}
