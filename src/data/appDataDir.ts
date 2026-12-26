import { invoke, isTauri } from '@tauri-apps/api/core';

/**
 * The app's own data folder, from our own Rust command and not `@tauri-apps/api/path`.
 *
 * On Android the path plugin's directory commands are synchronous and ask Kotlin for the answer while Tauri holds the
 * global plugin-store lock. The webview's main thread takes the same lock when a page finishes loading, so the two
 * wait on each other and the app freezes (ANR, #830). Our own command runs without that lock.
 */
export function appDataDir(): Promise<string> {
  return invoke<string>('app_data_dir');
}

/** Whether `dir` is the app's own data folder; never in the browser demo. */
export async function isAppDataDir(dir: string): Promise<boolean> {
  return isTauri() && dir === (await appDataDir());
}
