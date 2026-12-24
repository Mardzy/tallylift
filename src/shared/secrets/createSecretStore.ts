import { isTauri } from '@tauri-apps/api/core';
import { createBrowserSecretStore } from './browserSecretStore';
import { createPluginSecretStore } from './pluginSecretStore';
import type { SecretStore } from './secretStore';

/**
 * The keystore store inside the Tauri app, the localStorage one in a browser (dev and tests only).
 *
 * The plugin is registered in every Tauri build, so this picks it for all of them. When the device has no working
 * store (Linux without a Secret Service), every call rejects with a SecretStoreError whose `unavailable` is true
 * instead of falling back to localStorage or a file.
 */
export function createSecretStore(): SecretStore {
  return isTauri() ? createPluginSecretStore() : createBrowserSecretStore();
}

let shared: SecretStore | undefined;

/** The app's one secret store, made on first use. */
export function getSecretStore(): SecretStore {
  shared ??= createSecretStore();
  return shared;
}
