/** The phone's speech recogniser, as the web layer sees it. Rejections are `ERR_*` codes (see dictationCodes.ts). */
export interface DictationApi {
  /** Is there a recogniser to ask? */
  available: () => Promise<boolean>;
  /** Listen for one phrase. `onPartial` gets the words so far; resolves with the whole phrase. */
  start: (onPartial: (text: string) => void) => Promise<string>;
  /** Stop listening; `start` then resolves with what was heard. */
  stop: () => Promise<void>;
  /** Stop and drop it; `start` rejects with `ERR_CANCELLED`. */
  cancel: () => Promise<void>;
}

/** True only inside the Android app: the speech plugin is compiled in for Android only. */
export function dictationPluginPresent(
  w: { __TAURI_INTERNALS__?: unknown } = globalThis as { __TAURI_INTERNALS__?: unknown },
  ua = globalThis.navigator?.userAgent ?? '',
): boolean {
  return w.__TAURI_INTERNALS__ !== undefined && /Android/.test(ua);
}
