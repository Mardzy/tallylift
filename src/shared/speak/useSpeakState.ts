// Reading text aloud with Android's own voice (#1029): the `speak` half of the speech plugin. Outside the Android app
// there is no plugin, and nothing is said.
import { invoke } from '@tauri-apps/api/core';
import * as React from 'react';
import { dictationPluginPresent } from '../dictation';

export interface SpeakApi {
  speak: (text: string) => Promise<void>;
  /** Cut off what is being said, so the microphone doesn't hear it. */
  stop: () => Promise<void>;
}

export const pluginSpeakApi: SpeakApi = {
  speak: async text => {
    if (dictationPluginPresent()) await invoke('plugin:speech|speak', { text });
  },
  stop: async () => {
    if (dictationPluginPresent()) await invoke('plugin:speech|stop_speaking');
  },
};

/** `speak` and `hush`, which never fail: the text is on screen too. Leaving the screen stops the voice. */
export function useSpeakState(api: SpeakApi = pluginSpeakApi) {
  const speak = React.useCallback((text: string) => void api.speak(text).catch(() => undefined), [api]);
  const hush = React.useCallback(() => void api.stop().catch(() => undefined), [api]);
  React.useEffect(() => () => hush(), [hush]);
  return { speak, hush };
}
