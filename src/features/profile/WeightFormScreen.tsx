import { WeightFormBody } from './WeightFormBody';
import { WeightFormProvider } from './WeightFormContext';
import type { WeightFormOptions } from './useWeightFormState';

/** The Add and Edit bodyweight screen: the form over profile.md. */
export function WeightFormScreen({ store, date }: WeightFormOptions) {
  return (
    <WeightFormProvider store={store} date={date}>
      <WeightFormBody />
    </WeightFormProvider>
  );
}
