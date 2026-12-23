import * as React from 'react';
import { Controller, type Control } from 'react-hook-form';
import { DescriptionView, type DescriptionRender } from './DescriptionView';
import type { EditSplitValues } from './editSplitSchema';

/** The split's description, in a text area. */
export function DescriptionField({ control }: { control: Control<EditSplitValues> }) {
  const render = React.useCallback(
    ({ field, fieldState }: DescriptionRender) => <DescriptionView field={field} fieldState={fieldState} />,
    [],
  );
  return <Controller control={control} name="description" render={render} />;
}
