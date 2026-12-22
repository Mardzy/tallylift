import { isTauri } from '@tauri-apps/api/core';
import { createBrowserSecretStore } from './browserSecretStore';
import { createPluginSecretStore } from './pluginSecretStore';
import type { SecretStore } from './secretStore';

/** The keystore store inside the Tauri app, the localStorage one in a browser (dev and tests only). */
export function createSecretStore(): SecretStore {
  return isTauri() ? createPluginSecretStore() : createBrowserSecretStore();
}

let shared: SecretStore | undefined;

/** The app's one secret store, made on first use. */
export function getSecretStore(): SecretStore {
  shared ??= createSecretStore();
  return shared;
}
