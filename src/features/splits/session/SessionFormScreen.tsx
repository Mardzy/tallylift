import { SessionFormBody } from './SessionFormBody';
import { SessionFormProvider } from './SessionFormContext';
import type { SessionFormOptions } from './useSessionFormState';

/** Add session (#/splits/new) and Edit session (#/splits/:session/edit). Back and Cancel go up to the session, or to Splits. */
export function SessionFormScreen(options: SessionFormOptions) {
  return (
    <SessionFormProvider {...options}>
      <SessionFormBody />
    </SessionFormProvider>
  );
}
