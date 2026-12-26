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

// Counts saves and removes, so a slow load that answers after the person changed the key does not put its old answer back.
let changes = 0;
// What the person last asked the store to hold (null: nothing), for putting it right if a migration write lands after it.
let intent: string | null = null;

/** How long the screens wait for the keystore, as the GitHub token's load does (#315). */
export const KEY_LOAD_TIMEOUT_MS = 3000;

/**
 * Read the key from the secret store into memory, moving an older localStorage key there first. A key already in the
 * store wins over an old one. When the store fails the old key stays in localStorage (the coach store keeps writing it back) and `keyStatus` becomes `error`.
 */
export async function loadCoachKey(): Promise<void> {
  // A keystore that never answers must not leave the screens waiting: after a few seconds the status is `error`, and a
  // late answer still lands.
  const timer = setTimeout(() => {
    if (useCoachStore.getState().keyStatus === 'loading') useCoachStore.setState({ keyStatus: 'error' });
  }, KEY_LOAD_TIMEOUT_MS);
  const startedAt = changes;
  try {
    const store = getSecretStore();
    let key = await store.get('anthropicKey');
    if (changes !== startedAt) return;
    const legacy = readLegacyKey();
    if (legacy && !key) {
      await store.set('anthropicKey', legacy);
      if (changes !== startedAt) {
        // The person saved or removed a key while this write was in flight, and it may have landed after theirs: put theirs back.
        if (intent) await store.set('anthropicKey', intent);
        else await store.remove('anthropicKey');
        return;
      }
      key = legacy;
    }
    dropLegacyKey();
    // A key brings the button back for good, so a later launch whose keystore fails still shows it.
    useCoachStore.setState({ apiKey: key, keyStatus: 'ready', ...(key ? { buttonDismissed: false } : {}) });
  } catch {
    if (changes === startedAt) useCoachStore.setState({ keyStatus: 'error' });
  } finally {
    clearTimeout(timer);
  }
}

/** A write failed while the load was still pending, which the load now ignores: the screens must not wait on it for ever. */
function stopWaiting(): void {
  if (useCoachStore.getState().keyStatus === 'loading') useCoachStore.setState({ keyStatus: 'error' });
}

/** Save a key that has been checked. Rejects with a SecretStoreError when the store fails. */
export async function saveKey(key: string): Promise<void> {
  const value = key.trim();
  changes++;
  intent = value || null;
  try {
    await getSecretStore().set('anthropicKey', value);
  } catch (error) {
    stopWaiting();
    throw error;
  }
  // Whatever load failed earlier, an old copy must not come back on the next launch.
  dropLegacyKey();
  useCoachStore.setState({ apiKey: value || null, keyStatus: 'ready', buttonDismissed: !value });
}

/** Forget the key, which also hides the AI coach's button. The model and the About flag stay. Rejects with a SecretStoreError when the store fails. */
export async function removeKey(): Promise<void> {
  changes++;
  intent = null;
  try {
    await getSecretStore().remove('anthropicKey');
  } catch (error) {
    stopWaiting();
    throw error;
  }
  dropLegacyKey();
  useCoachStore.setState({ apiKey: null, keyStatus: 'ready', buttonDismissed: true });
}
