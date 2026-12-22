import * as React from 'react';
import { Controller, type Control } from 'react-hook-form';
import { GoalsView, type GoalsRender } from './GoalsView';
import type { ProfileFormValues } from './profileForm';

/** Goals, one per line, in a text area. */
export function GoalsField({ control }: { control: Control<ProfileFormValues> }) {
  const render = React.useCallback(
    ({ field, fieldState }: GoalsRender) => <GoalsView field={field} fieldState={fieldState} />,
    [],
  );
  return <Controller control={control} name="goals" render={render} />;
}
