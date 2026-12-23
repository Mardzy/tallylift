import { isTauri } from '@tauri-apps/api/core';
import { openUrl } from '@tauri-apps/plugin-opener';

/**
 * Opens a web page in the system browser. In the app the webview has no tabs, so the opener plugin hands the page
 * to the OS (desktop and Android); in a browser it is a new tab. The one way the app opens an outside page.
 */
export function openExternal(url: string): Promise<void> {
  if (isTauri()) return openUrl(url);
  window.open(url, '_blank', 'noopener,noreferrer');
  return Promise.resolve();
}
