import * as React from 'react';
import { Controller, type Control } from 'react-hook-form';
import type { ExerciseFormValues } from './exerciseForm';
import { TextAreaFieldView, type TextAreaRender } from './TextAreaFieldView';

export interface TextAreaFieldProps {
  control: Control<ExerciseFormValues>;
  name: 'description' | 'cues' | 'links';
  label: string;
  hint: string;
}

/** A multi-line text box bound to the form. The kit has none, and these three are the only ones. */
export function TextAreaField({ control, name, label, hint }: TextAreaFieldProps) {
  const render = React.useCallback(
    (args: TextAreaRender) => <TextAreaFieldView {...args} label={label} hint={hint} />,
    [label, hint],
  );
  return <Controller control={control} name={name} render={render} />;
}
