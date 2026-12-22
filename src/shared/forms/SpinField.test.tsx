import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { renderField, themes } from '../../../test/forms/renderField';
import { SpinField } from './SpinField';

afterEach(cleanup);

const schema = z.object({ reps: z.number('form.required').max(30, 'form.weight.tooHigh') });

describe.each(themes)('SpinField (%s)', (_, theme) => {
  it('holds a number, and shows a key error for a missing one', async () => {
    const onValid = vi.fn();
    renderField(
      {
        schema,
        defaults: { reps: 8 },
        onValid,
        children: control => <SpinField control={control} name="reps" label="Reps" min={1} max={30} />,
      },
      theme,
    );
    const input = screen.getByRole('spinbutton', { name: 'Reps' }) as HTMLInputElement;
    expect(input.value).toBe('8');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Required');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
    fireEvent.change(input, { target: { value: '12' } });
    fireEvent.blur(input);
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onValid.mock.calls[0]?.[0]).toEqual({ reps: 12 }));
  });

  it('keeps a typed decimal comma as typed while the number is the same', async () => {
    renderField({
      schema: z.object({ load: z.number('form.required') }),
      defaults: { load: 60 },
      onValid: vi.fn(),
      children: control => <SpinField control={control} name="load" label="Load" step={2.5} />,
    });
    const input = screen.getByRole('spinbutton', { name: 'Load' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '62,5' } });
    await waitFor(() => expect(input.value).toBe('62,5'));
  });
});
