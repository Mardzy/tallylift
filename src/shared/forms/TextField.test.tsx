import { fireEvent, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { renderField, themes } from '../../../test/forms/renderField';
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

  it('marks a required field for screen readers', () => {
    renderField(
      {
        schema,
        defaults: { name: '' },
        onValid: vi.fn(),
        children: control => <TextField control={control} name="name" label="Name" required />,
      },
      theme,
    );
    expect((screen.getByRole('textbox', { name: /Name/ }) as HTMLInputElement).required).toBe(true);
  });

  it('can be a password box, with help text under it', () => {
    renderField(
      {
        schema,
        defaults: { name: '' },
        onValid: vi.fn(),
        children: control => (
          <TextField control={control} name="name" label="Name" type="password" hint="Where to find it" />
        ),
      },
      theme,
    );
    expect(screen.getByLabelText(/Name/).getAttribute('type')).toBe('password');
    expect(screen.getByText('Where to find it')).toBeTruthy();
  });

  it('turns off capitals, autocorrect and spell check for something typed exactly', () => {
    renderField(
      {
        schema,
        defaults: { name: '' },
        onValid: vi.fn(),
        children: control => <TextField control={control} name="name" label="Name" literal />,
      },
      theme,
    );
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input.getAttribute('autocapitalize')).toBe('off');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
  });
});
