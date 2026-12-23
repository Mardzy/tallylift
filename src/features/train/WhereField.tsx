import { Controller, type Control, type ControllerRenderProps } from 'react-hook-form';
import type { SaveAsSessionValues } from './saveAsSessionSchema';
import { WhereRadios } from './WhereRadios';

const render = ({ field }: { field: ControllerRenderProps<SaveAsSessionValues, 'where'> }) => (
  <WhereRadios field={field} />
);

/** Where "Save as a session" keeps the session: outside the rotation, or at its end. */
export function WhereField({ control }: { control: Control<SaveAsSessionValues> }) {
  return <Controller control={control} name="where" render={render} />;
}
