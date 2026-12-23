import { SlotFormBody } from './SlotFormBody';
import { SlotFormProvider } from './SlotFormContext';
import type { SlotFormOptions } from './useSlotFormState';

/** Add exercise (#/splits/:session/slot/new-N) and Edit exercise (…/slot/N-M). Back and Cancel go to the session. */
export function SlotFormScreen(options: SlotFormOptions) {
  return (
    <SlotFormProvider key={options.slot} {...options}>
      <SlotFormBody />
    </SlotFormProvider>
  );
}
