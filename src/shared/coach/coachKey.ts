/* eslint-disable tallylift/state-in-state-hooks, tallylift/storage-in-stores -- the key's secret-store plumbing: it reads and cleans the older localStorage copy once, and a failure becomes the key's status here, not a screen's */
// Where the AI coach's Anthropic key lives (#316): the secret store (Android Keystore in the app, localStorage in a
// browser), never the coach's own persisted settings. Before #316 the key sat in `tallylift.coach`; `loadCoachKey`
// moves it across once and removes it from there.
import { getSecretStore } from '../secrets';
import { COACH_KEY, keepLegacyKey, useCoachStore } from './useCoachStore';

/** The key an older build left in the persisted coach settings, or null. */
function readLegacyKey(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(COACH_KEY) ?? 'null') as { state?: { apiKey?: unknown } } | null;
    const key = saved?.state?.apiKey;
    return typeof key === 'string' && key.trim() ? key.trim() : null;
  } catch {
    return null;
  }
}

/** Rewrite the persisted settings without the key. */
function dropLegacyKey(): void {
  try {
    const saved = JSON.parse(localStorage.getItem(COACH_KEY) ?? 'null') as { state?: Record<string, unknown> } | null;
    keepLegacyKey(false);
    if (!saved?.state || !('apiKey' in saved.state)) return;
    delete saved.state.apiKey;
    localStorage.setItem(COACH_KEY, JSON.stringify(saved));
  } catch {
    /* nothing to clean */
  }
}

/**
 * Read the key from the secret store into memory, moving an older localStorage key there first. A key already in the
 * store wins over an old one. When the store fails the old key stays in localStorage (the coach store keeps writing it back) and `keyStatus` becomes `error`.
 */
export async function loadCoachKey(): Promise<void> {
  const store = getSecretStore();
  try {
    let key = await store.get('anthropicKey');
    const legacy = readLegacyKey();
    if (legacy && !key) {
      await store.set('anthropicKey', legacy);
      key = legacy;
    }
    dropLegacyKey();
    useCoachStore.setState({ apiKey: key, keyStatus: 'ready' });
  } catch {
    useCoachStore.setState({ keyStatus: 'error' });
  }
}

/** Save a key that has been checked. Rejects with a SecretStoreError when the store fails. */
export async function saveKey(key: string): Promise<void> {
  const value = key.trim();
  await getSecretStore().set('anthropicKey', value);
  useCoachStore.setState({ apiKey: value || null, keyStatus: 'ready' });
}

/** Forget the key. The model and the About flag stay. Rejects with a SecretStoreError when the store fails. */
export async function removeKey(): Promise<void> {
  await getSecretStore().remove('anthropicKey');
  useCoachStore.setState({ apiKey: null });
}
