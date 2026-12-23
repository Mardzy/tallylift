import { AddActivityBody } from './AddActivityBody';
import { AddActivityProvider } from './AddActivityContext';
import type { AddActivityOptions } from './useAddActivityState';

/** Add activity, at #/activity: a run, a ride, a spin class or a game, logged for today. */
export function AddActivityScreen(props: AddActivityOptions) {
  return (
    <AddActivityProvider {...props}>
      <AddActivityBody />
    </AddActivityProvider>
  );
}
