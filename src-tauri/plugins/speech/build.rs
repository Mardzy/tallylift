const COMMANDS: &[&str] = &[
    "can_dictate",
    "start_dictation",
    "stop_dictation",
    "cancel_dictation",
    "speak",
    "stop_speaking",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
