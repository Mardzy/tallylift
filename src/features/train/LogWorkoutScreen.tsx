import { LogWorkoutBody } from './LogWorkoutBody';
import { LogWorkoutProvider } from './LogWorkoutContext';
import type { LogWorkoutOptions } from './useLogWorkoutState';

/** Log a workout, at #/oneoff: a workout for today only. */
export function LogWorkoutScreen(props: LogWorkoutOptions) {
  return (
    <LogWorkoutProvider {...props}>
      <LogWorkoutBody />
    </LogWorkoutProvider>
  );
}
