import * as React from 'react';
import { Controller, type Control } from 'react-hook-form';
import { NotesView, type NotesRender } from './NotesView';
import type { SlotValues } from './slotSchema';

/** The slot's notes, in a text area. */
export function NotesField({ control }: { control: Control<SlotValues> }) {
  const render = React.useCallback(
    ({ field, fieldState }: NotesRender) => <NotesView field={field} fieldState={fieldState} />,
    [],
  );
  return <Controller control={control} name="notes" render={render} />;
}
