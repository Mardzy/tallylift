import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { NumberField } from './NumberField';
import { parseNumber } from './parseNumber';
import { renderField, themes } from '../../../test/forms/renderField';

afterEach(cleanup);

const schema = z.object({
  weight: z.string().superRefine((t, ctx) => {
    const n = parseNumber(t);
    if (n === null) ctx.addIssue({ code: 'custom', message: 'form.number.invalid' });
    else if (n > 400) ctx.addIssue({ code: 'custom', message: 'form.weight.tooHigh' });
  }),
});

describe.each(themes)('NumberField (%s)', (_, theme) => {
  const mount = () =>
    renderField(
      {
        schema,
        defaults: { weight: '' },
        onValid: () => undefined,
        children: control => (
          <NumberField
            control={control}
            name="weight"
            label="Weight"
            unit="kg"
            messageParams={{ min: 20, max: 400, unit: 'kg' }}
          />
        ),
      },
      theme,
    );

  it('shows the unit, a decimal keyboard, and keeps a typed comma as typed', () => {
    mount();
    const input = screen.getByRole('textbox', { name: 'Weight' }) as HTMLInputElement;
    expect(input.inputMode).toBe('decimal');
    expect(screen.getByText('kg')).toBeTruthy();
    fireEvent.change(input, { target: { value: '82,5' } });
    expect(input.value).toBe('82,5');
  });

  it('reads the error for an unreadable number, then for one over the range with its limits', async () => {
    mount();
    const input = screen.getByRole('textbox', { name: 'Weight' });
    fireEvent.change(input, { target: { value: 'abc' } });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Enter a number');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
    fireEvent.change(input, { target: { value: '500' } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Weight is too high. Enter 20 to 400 kg'));
  });

  it('marks a required field for screen readers', () => {
    renderField(
      {
        schema,
        defaults: { weight: '' },
        onValid: () => undefined,
        children: control => <NumberField control={control} name="weight" label="Weight" required />,
      },
      theme,
    );
    expect((screen.getByRole('textbox', { name: /Weight/ }) as HTMLInputElement).required).toBe(true);
  });
});
