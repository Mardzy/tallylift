// The voice workout screen (#1029): every await and store call. One command at a time.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { todayIso } from '../../../../lib/dates';
import { carryOut, readVoiceDay, type VoiceMemory } from '../../../../lib/voice-actions';
import { parseVoiceCommand } from '../../../../lib/voice-phrases';
import { dataKeys } from '../../../data/hooks';
import { englishDictationApi, useDictationState, type DictationApi } from '../../../shared/dictation';
import { useSettingsStore } from '../../../shared/settings';
import { readDoneByHand } from '../../../shared/storage/useTrainProgressStore';
import { useSpeakState, type SpeakApi } from '../../../shared/speak';
import { strings } from './strings';
import { promptText, resultText } from './voiceText';

export interface VoiceOptions {
  store: WritableStore;
  /** For tests. */
  dictationApi?: DictationApi;
  speakApi?: SpeakApi;
}

const now = () => ({ today: todayIso(), hour: new Date().getHours(), doneByHand: readDoneByHand });

export function useVoiceState({ store, dictationApi, speakApi }: VoiceOptions) {
  const units = useSettingsStore(s => s.units);
  const day = useQuery({
    queryKey: [...dataKeys.all, 'voice'],
    queryFn: () => readVoiceDay(store, now()),
    // Read again on every visit: the app keeps queries fresh for ever, and marking an exercise done writes no file.
    refetchOnMount: 'always',
  });
  const { speak, hush } = useSpeakState(speakApi);
  const [said, setSaid] = React.useState<string | null>(null);
  const [heard, setHeard] = React.useState('');
  const [asking, setAsking] = React.useState(false);
  const memory = React.useRef<VoiceMemory>({ pending: null, written: null });
  const busy = React.useRef(false);
  // An error from listening is old news once an answer has been tapped.
  const [answered, setAnswered] = React.useState(false);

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
  }, dictationApi ?? englishDictationApi);

  // Only a fresh read is read aloud: coming back, the cached set may already be logged.
  const greeting = day.data && day.isFetchedAfterMount ? promptText(day.data, units) : null;
  // Read the set that is due once, when the screen opens.
  const greeted = React.useRef(false);
  React.useEffect(() => {
    if (greeted.current || greeting === null || !dictation.available) return;
    greeted.current = true;
    speak(greeting);
  }, [greeting, dictation.available, speak]);

  const press = () => {
    if (!dictation.listening) hush();
    setAnswered(false);
    dictation.toggle();
  };

  const answer = (word: 'yes' | 'no') => {
    setAnswered(true);
    void act(word);
  };

  const problem =
    dictation.error === null || answered
      ? ''
      : dictation.error === 'ERR_PERMISSION_DENIED'
        ? strings.micDenied
        : strings.notUnderstood;

  return {
    loading: !day.isFetchedAfterMount,
    said: said ?? greeting ?? (day.error ? strings.failed : ''),
    heard,
    problem,
    asking,
    available: dictation.available,
    listening: dictation.listening,
    press,
    yes: () => answer('yes'),
    no: () => answer('no'),
  };
}

export type VoiceState = ReturnType<typeof useVoiceState>;
