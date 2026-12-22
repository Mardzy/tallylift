import { fireEvent, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { renderField, themes } from './renderField';
import { TextField } from './TextField';

afterEach(cleanup);

const schema = z.object({ name: z.string().min(1, 'form.required') });

describe.each(themes)('TextField (%s)', (_, theme) => {
  it('shows the error text for the schema key, announced as an alert, and clears it', async () => {
    const onValid = vi.fn();
    renderField(
      {
        schema,
        defaults: { name: '' },
        onValid,
        children: control => <TextField control={control} name="name" label="Name" />,
      },
      theme,
    );
    const input = screen.getByRole('textbox', { name: 'Name' });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('Required');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
    fireEvent.change(input, { target: { value: 'Paul' } });
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Paul' }));
  });
});
