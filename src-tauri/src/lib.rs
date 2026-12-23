// All app logic lives in the web UI (src/, lib/). Rust only registers the plugins it needs:
// dialog (pick the data folder), fs (read/write the markdown files), persisted-scope (remember
// the folder's permission across restarts), opener (open https links in the system browser). On Android (and
// macOS later) it also registers keyring-store, the secret store for the GitHub token and the Anthropic key (Android Keystore, macOS Keychain).
// On Android only it registers update-install, our own plugin that downloads, checks and installs TallyLift's updates.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_persisted_scope::init());
    #[cfg(any(target_os = "android", target_os = "macos"))]
    let builder = builder.plugin(tauri_plugin_keyring_store::init());
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_update_install::init());
    builder
        .run(tauri::generate_context!())
        .expect("error while running TallyLift");
}
