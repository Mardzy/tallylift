# speech: dictation and reading aloud

A local Tauri plugin, Android only (the app depends on it only for `target_os = "android"`). It is the native half of the
AI coach's mic button ([#133](https://github.com/Mardzy/tallylift/issues/133)). Android's WebView has no Web Speech API,
so the web layer cannot listen by itself.

It hears one phrase through Android's `SpeechRecognizer` and returns text. It records nothing to disk, keeps nothing, logs
nothing and has no network code of its own. Where the sound goes is the phone's speech service's business: on the phone
when the language pack is installed (`EXTRA_PREFER_OFFLINE`), otherwise through the speech service the phone uses (usually
Google's). The privacy text in About says so.

| Part | What |
|---|---|
| `src/lib.rs` | Registers the Kotlin plugin and forwards four commands. Turns a rejection into its `ERR_*` code. |
| `android/.../SpeechRules.kt` | Pure mapping of Android's error numbers to our codes. Tested in `SpeechRulesTest.kt`. |
| `android/.../SpeechPlugin.kt` | Asks for the microphone the first time, creates and destroys the recognizer on the main thread, streams partial text. |

## Commands

Called as `invoke('plugin:speech|<command>', args)`. A failure rejects with the code string alone.

| Command | Arguments | Result |
|---|---|---|
| `can_dictate` | none | `{ available }`: the phone has a speech recognizer. |
| `start_dictation` | `onPartial` (a `Channel<{ text }>`), `language` (optional tag; a voice workout sends `en-GB`) | `{ text }` when the phrase ends. Asks for `RECORD_AUDIO` first. |
| `stop_dictation` | none | Ends listening; `start_dictation` then resolves with what was heard. |
| `cancel_dictation` | none | Drops it; `start_dictation` rejects with `ERR_CANCELLED`. |
| `speak` | `text` | Reads it aloud with Android's text-to-speech (voice workout, behind a flag, [#1029](https://github.com/Mardzy/tallylift/issues/1029)), cutting off what was being said. |
| `stop_speaking` | none | Stops the voice. |

Codes: `ERR_PERMISSION_DENIED`, `ERR_NO_SPEECH`, `ERR_NETWORK`, `ERR_UNAVAILABLE`, `ERR_BUSY`, `ERR_AUDIO`,
`ERR_CANCELLED`, `ERR_UNKNOWN`. The web layer is `src/shared/dictation/`.
