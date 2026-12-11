// All app logic lives in the web UI (src/, lib/). Rust only registers the plugins it needs:
// dialog (pick the data folder), fs (read/write the markdown files), persisted-scope (remember
// the folder's permission across restarts).
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_persisted_scope::init())
        .run(tauri::generate_context!())
        .expect("error while running TallyLift");
}
