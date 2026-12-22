import { MeasurementFormBody } from './MeasurementFormBody';
import { MeasurementFormProvider } from './MeasurementFormContext';
import type { MeasurementFormOptions } from './useMeasurementFormState';

/** The Add and Edit measurements screen: the form over profile.md. */
export function MeasurementFormScreen({ store, date }: MeasurementFormOptions) {
  return (
    <MeasurementFormProvider store={store} date={date}>
      <MeasurementFormBody />
    </MeasurementFormProvider>
  );
}
