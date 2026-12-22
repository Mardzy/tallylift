import { FluentProvider, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { zodResolver } from '@hookform/resolvers/zod';
import { render } from '@testing-library/react';
import { Button } from '../../src/ui';
import * as React from 'react';
import { useForm, type Control, type FieldValues, type Resolver } from 'react-hook-form';
import type { z } from 'zod';

export const themes = [
  ['light', webLightTheme],
  ['dark', webDarkTheme],
] as const;

export const SAVE = 'Save';

type Theme = (typeof themes)[number][1];

interface HarnessProps<TValues extends FieldValues> {
  schema: z.ZodType<TValues>;
  defaults: TValues;
  children: (control: Control<TValues>) => React.ReactElement;
  onValid: (values: TValues) => void;
}

function Harness<TValues extends FieldValues>({ schema, defaults, children, onValid }: HarnessProps<TValues>) {
  const { control, handleSubmit } = useForm<TValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<TValues>,
    defaultValues: defaults as never,
    mode: 'onChange',
  });
  const submit = React.useMemo(() => handleSubmit(onValid), [handleSubmit, onValid]);
  return (
    <form onSubmit={submit}>
      {children(control)}
      <Button type="submit">{SAVE}</Button>
    </form>
  );
}

/** Renders one field inside a real form with a zod schema that carries message keys, in the given theme. */
export function renderField<TValues extends FieldValues>(props: HarnessProps<TValues>, theme: Theme = webLightTheme) {
  return render(
    <FluentProvider theme={theme}>
      <Harness {...props} />
    </FluentProvider>,
  );
}
