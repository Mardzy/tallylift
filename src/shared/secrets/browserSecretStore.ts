/* eslint-disable tallylift/state-in-state-hooks -- storage plumbing: a failure must become a SecretStoreError that never carries the value, so this file catches it itself */
import { SECRET_KEYS, SecretStoreError, toSecret, type SecretKey, type SecretStore } from './secretStore';

const PREFIX = 'tallylift.secret.';
const slot = (key: SecretKey) => PREFIX + SECRET_KEYS[key];

/**
 * Secrets in localStorage. For the browser build and tests only: localStorage is readable by any script on the page
 * and is not encrypted. Tauri builds use the keystore store instead.
 */
export function createBrowserSecretStore(): SecretStore {
  const guard = async <T>(operation: 'get' | 'set' | 'remove', key: SecretKey, run: () => T): Promise<T> => {
    try {
      return run();
    } catch {
      throw new SecretStoreError(operation, key);
    }
  };
  return {
    get: key => guard('get', key, () => toSecret(localStorage.getItem(slot(key)))),
    set: (key, value) =>
      guard('set', key, () => {
        if (value) localStorage.setItem(slot(key), value);
        else localStorage.removeItem(slot(key));
      }),
    remove: key => guard('remove', key, () => localStorage.removeItem(slot(key))),
  };
}
