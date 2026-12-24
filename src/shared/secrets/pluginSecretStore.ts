/* eslint-disable tallylift/state-in-state-hooks -- storage plumbing: a failure must become a SecretStoreError that never carries the value, so this file catches it itself */
import { deletePasswords, getPasswords, setPasswords } from 'tauri-plugin-keyring-store-api';
import {
  SECRET_KEYS,
  SecretStoreError,
  isStoreUnavailable,
  toSecret,
  type SecretKey,
  type SecretStore,
} from './secretStore';

/**
 * Secrets in the OS keystore through `tauri-plugin-keyring-store`: the Android Keystore, the macOS Keychain, Windows Credential Manager or the Linux Secret Service.
 * Reads need no prompt, so a background sync can read the token. A missing key reads as null.
 */
export function createPluginSecretStore(): SecretStore {
  const guard = async <T>(operation: 'get' | 'set' | 'remove', key: SecretKey, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      throw new SecretStoreError(operation, key, isStoreUnavailable(error));
    }
  };
  return {
    get: key => guard('get', key, async () => toSecret((await getPasswords([SECRET_KEYS[key]]))[0])),
    set: (key, value) =>
      guard('set', key, () =>
        value ? setPasswords([{ account: SECRET_KEYS[key], secret: value }]) : deletePasswords([SECRET_KEYS[key]]),
      ),
    remove: key => guard('remove', key, () => deletePasswords([SECRET_KEYS[key]])),
  };
}
