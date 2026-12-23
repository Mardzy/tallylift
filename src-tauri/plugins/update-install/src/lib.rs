//! TallyLift's own Android update installer. All the work is in Kotlin (`android/`): this crate only registers the
//! Kotlin plugin and forwards four commands to it, so the web layer never opens its content security policy to
//! download anything. The crate is compiled for Android only.
//!
//! Every failure reaches the web layer as a code such as `ERR_HASH_MISMATCH`, never a sentence.

use serde::{Deserialize, Serialize};
use tauri::{
    ipc::Channel,
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

const PLUGIN_IDENTIFIER: &str = "app.tallylift.updateinstall";

/// What the web layer is told while a download runs.
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Progress {
    /// `downloading`, `verifying` or `ready`.
    pub phase: String,
    pub received: u64,
    /// 0 when the server did not say.
    pub total: u64,
}

/// The facts about a downloaded and verified APK.
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Downloaded {
    pub version: String,
    pub version_code: u64,
}

#[derive(Serialize, Deserialize)]
pub struct Permission {
    pub allowed: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DownloadArgs {
    url: String,
    version: String,
    on_progress: Channel<Progress>,
}

struct UpdateInstall<R: Runtime>(PluginHandle<R>);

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
async fn download_update<R: Runtime>(
    app: tauri::AppHandle<R>,
    url: String,
    version: String,
    on_progress: Channel<Progress>,
) -> Result<Downloaded, String> {
    app.state::<UpdateInstall<R>>()
        .0
        .run_mobile_plugin_async(
            "downloadUpdate",
            DownloadArgs {
                url,
                version,
                on_progress,
            },
        )
        .await
        .map_err(code_of)
}

#[tauri::command]
async fn install_update<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.state::<UpdateInstall<R>>()
        .0
        .run_mobile_plugin_async::<()>("installUpdate", ())
        .await
        .map_err(code_of)
}

#[tauri::command]
async fn can_install_unknown_apps<R: Runtime>(
    app: tauri::AppHandle<R>,
) -> Result<Permission, String> {
    app.state::<UpdateInstall<R>>()
        .0
        .run_mobile_plugin_async("canInstallUnknownApps", ())
        .await
        .map_err(code_of)
}

#[tauri::command]
async fn open_install_settings<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.state::<UpdateInstall<R>>()
        .0
        .run_mobile_plugin_async::<()>("openInstallSettings", ())
        .await
        .map_err(code_of)
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("update-install")
        .invoke_handler(tauri::generate_handler![
            download_update,
            install_update,
            can_install_unknown_apps,
            open_install_settings
        ])
        .setup(|app, api| {
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "UpdateInstallPlugin")?;
            app.manage(UpdateInstall(handle));
            Ok(())
        })
        .build()
}
