import { VoiceScreen } from './VoiceScreen';
import { useVoiceState, type VoiceOptions } from './useVoiceState';
import { VoiceProvider } from './voiceContext';

/** Voice workout (#1029), at #/today/voice (behind the voiceWorkout flag). */
export function VoiceContainer({ back, ...options }: VoiceOptions & { back: string }) {
  const state = useVoiceState(options);
  return (
    <VoiceProvider value={state}>
      <VoiceScreen back={back} />
    </VoiceProvider>
  );
}
