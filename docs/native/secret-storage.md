# Secret storage (Android Keystore)

Decided by Paul (#295): the GitHub token and the Anthropic key live in the Android Keystore, through a Tauri plugin.
Issue #313 picks and installs the plugin; the issues that move each secret over (#314, #315, #316) use it. **Nothing
calls it yet.**

## What is stored where

| Secret | Today | After #314-#316 |
|---|---|---|
| GitHub token | localStorage | secret store |
| Anthropic key | localStorage | secret store |
| Everything else (queue, settings, data) | app storage / localStorage | unchanged |

## The plugin: `tauri-plugin-keyring-store` 0.3

Rust crate `tauri-plugin-keyring-store`, JS package `tauri-plugin-keyring-store-api` (MIT OR Apache-2.0).

- **Android:** the `android-native-keyring-store` crate (keyring-core family, MIT OR Apache-2.0) keeps each value in
  `SharedPreferences`, encrypted with a key held in the Android Keystore. Works from API 24 (our `minSdk`). Reads
  need no user prompt, so a background sync can read the token.
- **macOS:** Keychain (for the later Mac build). Windows and Linux are supported by the plugin but we don't compile it
  there (`Cargo.toml` target table), so CI's Linux check needs no D-Bus libraries.
- **API we use:** `setPasswords`, `getPasswords`, `deletePasswords` from the JS package, keyed by account name. Reads of
  a missing key return nothing, not an error.
- **Capability** (`src-tauri/capabilities/secrets.json`, Android and macOS only): only `allow-get-passwords`,
  `allow-set-passwords`, `allow-delete-passwords`. The plugin's default set also exposes plain-text export, vault and
  Stronghold-style commands; we don't enable them. The plugin has no per-key scope, so the web code could read any key
  in the app's own service; our keys are fixed names in one module (added by #314).

## Options considered

| Plugin | Android Keystore | macOS | Maintenance (npm/crates, 2026-12) | Verdict |
|---|---|---|---|---|
| `tauri-plugin-keyring-store` 0.3.2 | yes, via android-native-keyring-store 1.x | yes | 0.3.x, updated 2026-11, ~17k downloads, one maintainer; the Android backend belongs to the keyring-core org | **chosen** |
| `@impierce/tauri-plugin-keystore` 2.1.0-alpha.2 | yes | no (iOS and Android only) | alpha, updated 2026-09, ~13k downloads | rejected: every store and retrieve **requires a biometric prompt** and fails on a phone without enrolled biometrics, which breaks a silent background sync |
| `tauri-plugin-secure-keystore` 0.0.3-beta.1 | yes (own AES-GCM key in Keystore) | yes | beta, first release 2026-09, ~1.4k downloads, one maintainer | rejected for now: very new, ships its own crypto and a password-lock feature we don't need; worth re-checking later |
| `tauri-plugin-stronghold` 3.0.0-alpha | no (encrypted snapshot file, not the Keystore) | n/a | official, alpha | rejected: not the Keystore, and we'd have to guard a vault password |
| `tauri-plugin-keyring` 0.1.0 | no (desktop `keyring` crate) | yes | last release 2024-12 | rejected: no Android support |

## Check on a phone

Not testable in CI. After #314 lands, step 4 of
[`android-device-checklist.md`](android-device-checklist.md) covers connecting, closing, reopening, and syncing.
For #313 alone, a trivial check is a debug build calling `setPasswords([{ account: 'tallylift.test', secret: 'x' }])`
then `getPasswords(['tallylift.test'])` from the WebView console (`chrome://inspect`).
