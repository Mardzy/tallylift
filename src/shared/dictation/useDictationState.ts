import * as React from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import { dictationErrorCode, type DictationErrorCode } from './dictationCodes';
import { dictationPluginPresent, type DictationApi } from './dictationApi';

const PLUGIN = 'plugin:speech|';

/** `language`: a tag such as "en-GB"; without one, the phone's own. */
const speechApi = (language?: string): DictationApi => ({
  available: async () =>
    dictationPluginPresent() && (await invoke<{ available: boolean }>(`${PLUGIN}can_dictate`)).available,
  start: async onPartial => {
    const channel = new Channel<{ text: string }>();
    channel.onmessage = message => onPartial(message.text);
    return (await invoke<{ text: string }>(`${PLUGIN}start_dictation`, { onPartial: channel, language })).text;
  },
  stop: async () => {
    await invoke(`${PLUGIN}stop_dictation`);
  },
  cancel: async () => {
    await invoke(`${PLUGIN}cancel_dictation`);
  },
});

export const pluginDictationApi = speechApi();
/** For fixed English phrases (a voice workout), whatever the phone's language is. */
export const englishDictationApi = speechApi('en-GB');

export interface Dictation {
  /** The phone has a speech recogniser: show the mic. False on the web and on desktop. */
  available: boolean;
  listening: boolean;
  /** Why the last try gave no text, or null. Cleared by the next try. */
  error: DictationErrorCode | null;
  /** Start listening, or end listening and keep what was heard. */
  toggle: () => void;
}

/**
 * Push-to-talk for one phrase. `onText` gets the words so far while the person speaks and the whole phrase at the end
 * (`final`). Leaving the screen cancels a phrase that is still being heard. `api` is for tests.
 */
export function useDictationState(
  onText: (text: string, final: boolean) => void,
  api: DictationApi = pluginDictationApi,
): Dictation {
  const [available, setAvailable] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const [error, setError] = React.useState<DictationErrorCode | null>(null);
  const live = React.useRef(false);
  /** Which listening this is: a late partial or result from an earlier one is ignored. */
  const session = React.useRef(0);
  const latest = React.useRef(onText);
  React.useLayoutEffect(() => {
    latest.current = onText;
  });

  React.useEffect(() => {
    let alive = true;
    api.available().then(
      yes => alive && setAvailable(yes),
      () => alive && setAvailable(false),
    );
    return () => {
      alive = false;
    };
  }, [api]);

  // Leaving the screen with the microphone open: drop it.
  React.useEffect(
    () => () => {
      if (live.current) void api.cancel().catch(() => undefined);
    },
    [api],
  );

  const begin = () => {
    live.current = true;
    const id = ++session.current;
    setError(null);
    setListening(true);
    api
      .start(text => {
        // A late partial after the result (or after a newer listening began) must not overwrite it.
        if (id === session.current && live.current) latest.current(text, false);
      })
      .then(
        text => {
          if (id !== session.current) return;
          live.current = false;
          setListening(false);
          latest.current(text, true);
        },
        (reason: unknown) => {
          if (id !== session.current) return;
          live.current = false;
          setListening(false);
          const code = dictationErrorCode(reason);
          if (code !== 'ERR_CANCELLED') setError(code);
        },
      );
  };

  const toggle = () => {
    if (!listening) return begin();
    void api.stop().catch(() => undefined);
  };

  return { available, listening, error, toggle };
}
