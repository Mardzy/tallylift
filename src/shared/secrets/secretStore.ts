// The one interface the screens use for secrets (the GitHub token, the Anthropic key), so they do not care where a
// secret lives (#314). Tauri builds keep them in the Android Keystore (macOS Keychain later) through
// `tauri-plugin-keyring-store`; the browser build keeps them in localStorage. See docs/native/secret-storage.md.
//
// The plugin has no per-key scope, so this module owns the key names: code asks for a `SecretKey`, never a free string.

/** The accounts we store. Fixed names in one place; add a name here, never build one elsewhere. */
export const SECRET_KEYS = {
  githubToken: 'tallylift.github-token',
  anthropicKey: 'tallylift.anthropic-key',
} as const;

export type SecretKey = keyof typeof SECRET_KEYS;

export interface SecretStore {
  /** The saved secret, or null when there is none. */
  get(key: SecretKey): Promise<string | null>;
  /** Save a secret. A blank value removes it. */
  set(key: SecretKey, value: string): Promise<void>;
  /** Forget a secret. Removing one that is not there is not an error. */
  remove(key: SecretKey): Promise<void>;
}

export type SecretOperation = 'get' | 'set' | 'remove';

/**
 * A secret could not be read or written. The message names the operation and the key, never the value, and carries no
 * `cause`, so nothing a plugin or the browser puts in its own error can reach a log or the screen.
 */
export class SecretStoreError extends Error {
  readonly operation: SecretOperation;
  readonly key: SecretKey;

  constructor(operation: SecretOperation, key: SecretKey) {
    super(`Could not ${operation} the secret "${key}"`);
    this.name = 'SecretStoreError';
    this.operation = operation;
    this.key = key;
  }
}

/** Blank or missing counts as no secret. */
export function toSecret(value: string | null | undefined): string | null {
  return value ? value : null;
}
