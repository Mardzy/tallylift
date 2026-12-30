import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { VoiceState } from './useVoiceState';

const VoiceContext = createContext<VoiceState | undefined>(undefined);

export const VoiceProvider = VoiceContext.Provider;

export function useVoiceContext<T>(selector: (state: VoiceState) => T): T {
  return useContextSelector(VoiceContext, state => {
    if (!state) throw new Error('useVoiceContext outside VoiceProvider');
    return selector(state);
  });
}
