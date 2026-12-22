// The AI coach's settings on this device (#127): the person's own Anthropic API key, the model, and whether they have
// read About. Like the GitHub sync token, the key lives in device storage only: never in the data folder, never
// synced (Keychain is a later, shared follow-up). The chat (#128) reads it from here.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_MODEL, MODELS } from '../../../lib/agent/client';

export type ModelId = (typeof MODELS)[number];
export const COACH_KEY = 'tallylift.coach';

export interface CoachState {
  /** The saved, checked key, or null. */
  apiKey: string | null;
  model: ModelId;
  /** About the AI coach was opened through Get started once, so the key form no longer sends the person there first. */
  aboutSeen: boolean;
  /** Where to go after a key is checked (the screen the person started from). Memory only; null means AI coach settings. */
  returnTo: string | null;
  /** The key flow started in the chat: open it again on return. Memory only. */
  reopenChat: boolean;
}

/** Any saved shape (or none) to valid state: a blank key counts as none, an unknown model falls back to the default. */
export function toCoachState(saved: unknown): Omit<CoachState, 'returnTo' | 'reopenChat'> {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const key = typeof s.apiKey === 'string' ? s.apiKey.trim() : '';
  return {
    apiKey: key || null,
    model: MODELS.find(m => m === s.model) ?? DEFAULT_MODEL,
    aboutSeen: s.aboutSeen === true,
  };
}

export const useCoachStore = create<CoachState>()(
  persist(() => ({ ...toCoachState(null), returnTo: null as string | null, reopenChat: false as boolean }), {
    name: COACH_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    partialize: ({ apiKey, model, aboutSeen }) => ({ apiKey, model, aboutSeen }),
    merge: (saved, current) => ({ ...current, ...toCoachState(saved) }),
  }),
);

/** Save a key that has been checked. */
export function saveKey(key: string): void {
  useCoachStore.setState({ apiKey: key.trim() || null });
}

/** Forget the key. The model and the About flag stay. */
export function removeKey(): void {
  useCoachStore.setState({ apiKey: null });
}

export function setModel(model: ModelId): void {
  useCoachStore.setState({ model });
}

export function markAboutSeen(): void {
  useCoachStore.setState({ aboutSeen: true });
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
