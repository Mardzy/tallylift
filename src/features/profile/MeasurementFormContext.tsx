import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import {
  useMeasurementFormState,
  type MeasurementFormOptions,
  type MeasurementFormState,
} from './useMeasurementFormState';

const MeasurementFormContext = createContext<MeasurementFormState | undefined>(undefined);

/** One slice of the measurements form's state. Throws outside the provider: that is a bug. */
export function useMeasurementFormContext<T>(selector: (state: MeasurementFormState) => T): T {
  return useContextSelector(MeasurementFormContext, value => {
    if (!value) throw new Error('wrap the measurements form in <MeasurementFormProvider>');
    return selector(value);
  });
}

export function MeasurementFormProvider({
  children,
  ...options
}: MeasurementFormOptions & { children: React.ReactNode }) {
  const state = useMeasurementFormState(options);
  return <MeasurementFormContext.Provider value={state}>{children}</MeasurementFormContext.Provider>;
}
