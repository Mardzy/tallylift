import { isTauri } from '@tauri-apps/api/core';
import { createBrowserSecretStore } from './browserSecretStore';
import { createPluginSecretStore } from './pluginSecretStore';
import type { SecretStore } from './secretStore';

/**
 * The keystore store inside the Tauri app, the localStorage one in a browser (dev and tests only).
 *
 * The plugin is registered only in Android and macOS builds (src-tauri/Cargo.toml target table), and this picks it for
 * any Tauri build. A Windows or Linux desktop build has no keystore, so every call rejects with a SecretStoreError
 * instead of falling back to localStorage; we do not ship those builds. Add a platform guard here if we ever do.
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
