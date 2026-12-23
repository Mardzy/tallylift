/** What the Android shell exposes to the page (`MainActivity.kt`, added with `addJavascriptInterface`). */
export interface SystemBarsBridge {
  setDark: (dark: boolean) => void;
}

declare global {
  interface Window {
    TallyLiftSystemBars?: SystemBarsBridge;
  }
}

/**
 * Tells the Android shell whether the app is dark, so the status and navigation bar icons and the window
 * background follow the app's theme and not only the phone's night mode. Does nothing outside Android.
 */
export function syncSystemBars(dark: boolean, bridge?: SystemBarsBridge): void {
  bridge?.setDark(dark);
}
