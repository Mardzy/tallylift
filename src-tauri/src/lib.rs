// All app logic lives in the web UI (src/, lib/). Rust only registers the plugins it needs:
// dialog (pick the data folder), fs (read/write the markdown files), persisted-scope (remember
// the folder's permission across restarts), opener (open https links in the system browser). It also
// registers keyring-store on every platform, the secret store for the GitHub token and the Anthropic key (Android Keystore,
// macOS Keychain, Windows Credential Manager, Linux Secret Service).
// On the desktop systems it registers the updater (see below). On Android only it registers update-install, our own plugin that downloads, checks and installs TallyLift's updates, and speech, which turns the microphone into text for the AI coach.

/// Whether this install can replace itself. macOS and Windows always can. On Linux only the AppImage can (the updater
/// swaps the AppImage file, which it finds through the `APPIMAGE` variable the AppImage runtime sets); a .deb or .rpm
/// belongs to the package manager, so the app shows a link to the release instead.
#[tauri::command]
fn can_self_update() -> bool {
    #[cfg(target_os = "linux")]
    {
        std::env::var_os("APPIMAGE").is_some()
    }
    #[cfg(not(target_os = "linux"))]
    {
        true
    }
}

/// The app's own data folder. The web layer calls this and not the path plugin's `appDataDir`: on Android the plugin's
/// directory commands wait on Kotlin while Tauri holds the global plugin-store lock, and the main thread needs that lock
/// when a page finishes loading, so the two wait on each other and the app freezes (#830). An app command runs without
/// that lock, and `async` keeps the wait for Kotlin off the IPC thread, which holds wry's own lock while it runs.
#[tauri::command(async)]
fn app_data_dir(app: tauri::AppHandle) -> Result<String, String> {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .map(|dir| dir.to_string_lossy().into_owned())
        .map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_keyring_store::init());
    #[cfg(target_os = "android")]
    let builder = builder
        .plugin(tauri_plugin_update_install::init())
        .plugin(tauri_plugin_speech::init());
    // Desktop builds: the updater reads its public key and endpoint from tauri.<os>.conf.json (macos, windows, linux), and
    // installs only an update whose signature verifies against that key. Process is for the restart after the install.
    #[cfg(any(target_os = "macos", target_os = "windows", target_os = "linux"))]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init());
    builder
        .invoke_handler(tauri::generate_handler![can_self_update, app_data_dir])
        .run(tauri::generate_context!())
        .expect("error while running TallyLift");
}
