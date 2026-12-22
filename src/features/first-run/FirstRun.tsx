import { FirstRunFrame } from './FirstRunFrame';
import { FirstRunProvider } from './firstRunContext';
import { StartScreen } from './StartScreen';
import type { FirstRunProps } from './types';
import { useFirstRunScreenState } from './useFirstRunScreenState';
import { WelcomeScreen } from './WelcomeScreen';

export type { FirstRunProps, StartKind } from './types';
export { COACH } from './coach';

/** The welcome screens, shown while no data folder is open: welcome, how to start, and the GitHub connect step. */
export function FirstRun(props: FirstRunProps) {
  const state = useFirstRunScreenState(props);
  if (state.screen === 'github') return <>{state.github}</>;
  return (
    <FirstRunProvider value={state}>
      <FirstRunFrame>{state.screen === 'welcome' ? <WelcomeScreen /> : <StartScreen />}</FirstRunFrame>
    </FirstRunProvider>
  );
}
