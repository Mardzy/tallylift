// The voice workout screen (#1029): every await and store call. One command at a time.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { todayIso } from '../../../../lib/dates';
import { carryOut, readVoiceDay, type VoiceMemory } from '../../../../lib/voice-actions';
import { parseVoiceCommand } from '../../../../lib/voice-phrases';
import { dataKeys } from '../../../data/hooks';
import { useDictationState, type DictationApi } from '../../../shared/dictation';
import { useSettingsStore } from '../../../shared/settings';
import { useSpeakState, type SpeakApi } from '../../../shared/speak';
import { strings } from './strings';
import { promptText, resultText } from './voiceText';

export interface VoiceOptions {
  store: WritableStore;
  /** For tests. */
  dictationApi?: DictationApi;
  speakApi?: SpeakApi;
}

const now = () => ({ today: todayIso(), hour: new Date().getHours() });

export function useVoiceState({ store, dictationApi, speakApi }: VoiceOptions) {
  const units = useSettingsStore(s => s.units);
  const day = useQuery({ queryKey: [...dataKeys.all, 'voice'], queryFn: () => readVoiceDay(store, now()) });
  const { speak, hush } = useSpeakState(speakApi);
  const [said, setSaid] = React.useState<string | null>(null);
  const [heard, setHeard] = React.useState('');
  const [asking, setAsking] = React.useState(false);
  const memory = React.useRef<VoiceMemory>({ pending: null, written: null });
  const busy = React.useRef(false);

  const say = (text: string) => {
    setSaid(text);
    speak(text);
  };

  const act = async (text: string) => {
    if (busy.current) return;
    busy.current = true;
    setHeard(text);
    try {
      const context = { store, units, clock: now(), memory: memory.current };
      const out = await carryOut(context, parseVoiceCommand(text, units));
      memory.current = out.memory;
      setAsking(out.memory.pending !== null);
      say(resultText(out.result, units));
    } catch {
      say(strings.failed);
    } finally {
      busy.current = false;
    }
  };

  const dictation = useDictationState((text, final) => {
    if (final) void act(text);
    else setHeard(text);
  }, dictationApi);

  const greeting = day.data ? promptText(day.data, units) : null;
  // Read the set that is due once, when the screen opens.
  const greeted = React.useRef(false);
  React.useEffect(() => {
    if (greeted.current || greeting === null || !dictation.available) return;
    greeted.current = true;
    speak(greeting);
  }, [greeting, dictation.available, speak]);

  const press = () => {
    if (!dictation.listening) hush();
    dictation.toggle();
  };

  const problem =
    dictation.error === null
      ? ''
      : dictation.error === 'ERR_PERMISSION_DENIED'
        ? strings.micDenied
        : strings.notUnderstood;

  return {
    loading: day.isLoading,
    said: said ?? greeting ?? (day.error ? strings.failed : ''),
    heard,
    problem,
    asking,
    available: dictation.available,
    listening: dictation.listening,
    press,
    yes: () => void act('yes'),
    no: () => void act('no'),
  };
}

export type VoiceState = ReturnType<typeof useVoiceState>;
