const COMMANDS: &[&str] = &[
    "download_update",
    "install_update",
    "can_install_unknown_apps",
    "open_install_settings",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
