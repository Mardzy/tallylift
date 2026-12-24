# Secret storage (OS credential store)

Decided by Paul (#295): the GitHub token and the Anthropic key live in the Android Keystore, through a Tauri plugin.
Issue #313 picked and installed the plugin; `src/shared/secrets` wraps it, and the GitHub token (#370) and the Anthropic
key (#371) are stored there.

## What is stored where

| Secret | Where it lives |
|---|---|
| GitHub token | secret store (an older localStorage copy is moved on first launch, then removed) |
| Anthropic key | secret store (same move) |
| Everything else (queue, settings, data) | app storage / localStorage |

## The plugin: `tauri-plugin-keyring-store` 0.3

Rust crate `tauri-plugin-keyring-store`, JS package `tauri-plugin-keyring-store-api` (MIT OR Apache-2.0).

- **Android:** the `android-native-keyring-store` crate (keyring-core family, MIT OR Apache-2.0) keeps each value in
  `SharedPreferences`, encrypted with a key held in the Android Keystore. Works from API 24 (our `minSdk`). Reads
  need no user prompt, so a background sync can read the token.
- **macOS:** Keychain.
- **Windows:** Credential Manager (DPAPI, tied to the signed-in Windows user), through `windows-native-keyring-store`.
- **Linux:** the Secret Service over D-Bus (GNOME Keyring, KWallet, KeePassXC), through
  `dbus-secret-service-keyring-store`. Building needs `libdbus-1-dev` (`check.yml` installs it). With no Secret
  Service running the plugin fails to start; `src/shared/secrets` turns that into a `SecretStoreError` with
  `unavailable: true`, the key and GitHub screens say so in plain words, and nothing is written to disk, a log or the
  data folder. There is no fallback store.
- **Registered everywhere:** the plugin is a plain dependency and `lib.rs` registers it on every platform.
- **API we use:** `setPasswords`, `getPasswords`, `deletePasswords` from the JS package, keyed by account name. Reads of
  a missing key return nothing, not an error.
- **Capability** (`src-tauri/capabilities/secrets.json`, every platform): only `allow-get-passwords`,
  `allow-set-passwords`, `allow-delete-passwords`. The plugin's default set also exposes plain-text export, vault and
  Stronghold-style commands; we don't enable them. The plugin has no per-key scope, so the web code could read any key
  in the app's own service; our keys are fixed names in one module (`src/shared/secrets`).

## Options considered

| Plugin | Android Keystore | macOS | Maintenance (npm/crates, 2026-12) | Verdict |
|---|---|---|---|---|
| `tauri-plugin-keyring-store` 0.3.2 | yes, via android-native-keyring-store 1.x | yes | 0.3.x, updated 2026-11, ~17k downloads, one maintainer; the Android backend belongs to the keyring-core org | **chosen** |
| `@impierce/tauri-plugin-keystore` 2.1.0-alpha.2 | yes | no (iOS and Android only) | alpha, updated 2026-09, ~13k downloads | rejected: every store and retrieve **requires a biometric prompt** and fails on a phone without enrolled biometrics, which breaks a silent background sync |
| `tauri-plugin-secure-keystore` 0.0.3-beta.1 | yes (own AES-GCM key in Keystore) | yes | beta, first release 2026-09, ~1.4k downloads, one maintainer | rejected for now: very new, ships its own crypto and a password-lock feature we don't need; worth re-checking later |
| `tauri-plugin-stronghold` 3.0.0-alpha | no (encrypted snapshot file, not the Keystore) | n/a | official, alpha | rejected: not the Keystore, and we'd have to guard a vault password |
| `tauri-plugin-keyring` 0.1.0 | no (desktop `keyring` crate) | yes | last release 2024-12 | rejected: no Android support |

## Check on a phone

Not testable in CI. For #313 alone, use a debug build (`pnpm android:build:debug`, install it, open
`chrome://inspect` on the desktop and inspect the app's WebView). `setPasswords` and friends are module exports, not
globals, and `withGlobalTauri` is off, so call the plugin's commands directly (the argument names are the Rust ones):

```js
const invoke = window.__TAURI_INTERNALS__.invoke;
await invoke('plugin:keyring-store|set_passwords', { entries: [{ account: 'tallylift.test', secret: 'hello' }] });
await invoke('plugin:keyring-store|get_passwords', { accounts: ['tallylift.test'] }); // ["hello"]
```

Then **force-stop the app and reopen it**, inspect again and run only the `get_passwords` line: it must still return
`["hello"]`. Clean up with
`await invoke('plugin:keyring-store|delete_passwords', { accounts: ['tallylift.test'] })`; a second `get_passwords`
returns `[null]`. Step 4 of [`android-device-checklist.md`](android-device-checklist.md) covers the
real flow (connect, close, reopen, sync).

## Limits to know

- **No per-key scope.** The plugin can't limit which accounts the web code reads, so any script running in the WebView
  could read every stored secret. The real protection is the Content Security Policy (#246) that keeps foreign
  scripts out of the WebView, plus one module owning the key names. The policy is in place (#246).
- **The app id scopes the stored keys.** Android keeps them in the app's own `SharedPreferences` and Keystore, so a
  different application id (for example the move to `app.tallylift`, #296) is a different app with an empty store.
  A changed id means entering the tokens again.
