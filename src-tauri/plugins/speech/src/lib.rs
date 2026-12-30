//! TallyLift's dictation for the AI coach. All the work is in Kotlin (`android/`): this crate only registers the Kotlin
//! plugin and forwards six commands to it. The compiled-in crate is Android only. The audio never reaches our code:
//! Android's speech recognizer hears it and hands back text.
//!
//! Every failure reaches the web layer as a code such as `ERR_NO_SPEECH`, never a sentence.

use serde::{Deserialize, Serialize};
use tauri::{
    ipc::Channel,
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

const PLUGIN_IDENTIFIER: &str = "app.tallylift.speech";

/// What the web layer is told while the person speaks: the words so far.
#[derive(Clone, Serialize, Deserialize)]
pub struct Partial {
    pub text: String,
}

/// The finished phrase.
#[derive(Serialize, Deserialize)]
pub struct Phrase {
    pub text: String,
}

#[derive(Serialize, Deserialize)]
pub struct Availability {
    pub available: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StartArgs {
    on_partial: Channel<Partial>,
    language: Option<String>,
}

#[derive(Serialize)]
struct SpeakArgs {
    text: String,
}

struct Speech<R: Runtime>(PluginHandle<R>);

/// The command error is the Kotlin side's code (`ERR_*`); anything else is `ERR_UNKNOWN`.
fn code_of(error: tauri::plugin::mobile::PluginInvokeError) -> String {
    use tauri::plugin::mobile::PluginInvokeError::InvokeRejected;
    match error {
        InvokeRejected(response) => response
            .code
            .filter(|code| code.starts_with("ERR_"))
            .unwrap_or_else(|| "ERR_UNKNOWN".to_string()),
        _ => "ERR_UNKNOWN".to_string(),
    }
}

#[tauri::command]
async fn can_dictate<R: Runtime>(app: tauri::AppHandle<R>) -> Result<Availability, String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async("canDictate", ())
        .await
        .map_err(code_of)
}

/// Listens for one phrase. Resolves with its text when the person stops talking (or `stop_dictation` is called).
#[tauri::command]
async fn start_dictation<R: Runtime>(
    app: tauri::AppHandle<R>,
    on_partial: Channel<Partial>,
    language: Option<String>,
) -> Result<Phrase, String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async("startDictation", StartArgs { on_partial, language })
        .await
        .map_err(code_of)
}

/// Ends listening early; the running `start_dictation` then resolves with what was heard.
#[tauri::command]
async fn stop_dictation<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async::<()>("stopDictation", ())
        .await
        .map_err(code_of)
}

/// Drops what was heard; the running `start_dictation` rejects with `ERR_CANCELLED`.
#[tauri::command]
async fn cancel_dictation<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async::<()>("cancelDictation", ())
        .await
        .map_err(code_of)
}

/// Reads `text` aloud with Android's text-to-speech, cutting off what was being said. Resolves once it is queued.
#[tauri::command]
async fn speak<R: Runtime>(app: tauri::AppHandle<R>, text: String) -> Result<(), String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async::<()>("speak", SpeakArgs { text })
        .await
        .map_err(code_of)
}

#[tauri::command]
async fn stop_speaking<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.state::<Speech<R>>()
        .0
        .run_mobile_plugin_async::<()>("stopSpeaking", ())
        .await
        .map_err(code_of)
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("speech")
        .invoke_handler(tauri::generate_handler![
            can_dictate,
            start_dictation,
            stop_dictation,
            cancel_dictation,
            speak,
            stop_speaking
        ])
        .setup(|app, api| {
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "SpeechPlugin")?;
            app.manage(Speech(handle));
            Ok(())
        })
        .build()
}
