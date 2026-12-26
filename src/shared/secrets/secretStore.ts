// The one interface the screens use for secrets (the GitHub token, the Anthropic key), so they do not care where a
// secret lives (#314). Tauri builds keep them in the OS credential store (Android Keystore, macOS Keychain, Windows Credential Manager, Linux Secret Service) through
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
  /** The device has no working secret store (on Linux: no Secret Service such as GNOME Keyring or KWallet is running). */
  readonly unavailable: boolean;

  constructor(operation: SecretOperation, key: SecretKey, unavailable = false) {
    super(`Could not ${operation} the secret "${key}"`);
    this.name = 'SecretStoreError';
    this.operation = operation;
    this.key = key;
    this.unavailable = unavailable;
  }
}

// What the keyring plugin says when Linux has no Secret Service: "dbus secret service init failed" with no session bus
// (backend.rs), and, with a bus but no keyring on it (a minimal window manager), the D-Bus name error: dbus-daemon's wording, or
// dbus-broker's "not activatable" (Fedora, Arch). Only these, so an
// Android Keystore or macOS failure, or "no storage access", is not called a missing service. Read here, never shown.
const UNAVAILABLE =
  /dbus secret service init failed|org\.freedesktop\.secrets was not provided|DBus error: The name is not activatable/i;

/** True when a plugin failure means the device has no secret store at all, not that one write failed. */
export function isStoreUnavailable(error: unknown): boolean {
  return UNAVAILABLE.test(error instanceof Error ? error.message : typeof error === 'string' ? error : '');
}

/** Blank or missing counts as no secret. */
export function toSecret(value: string | null | undefined): string | null {
  return value ? value : null;
}
