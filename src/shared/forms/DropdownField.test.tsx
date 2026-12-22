import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { DropdownField } from './DropdownField';
import { renderField, themes } from './renderField';

afterEach(cleanup);

const schema = z.object({ split: z.string().min(1, 'form.required') });
const options = [
  { value: 'ppl', label: 'Push pull legs' },
  { value: 'ul', label: 'Upper lower' },
];

describe.each(themes)('DropdownField (%s)', (_, theme) => {
  it('shows the key error until an option is chosen, then holds its value', async () => {
    const onValid = vi.fn();
    renderField(
      {
        schema,
        defaults: { split: '' },
        onValid,
        children: control => <DropdownField control={control} name="split" label="Split" options={options} />,
      },
      theme,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Required');
    fireEvent.click(screen.getByRole('combobox', { name: 'Split' }));
    fireEvent.click(await screen.findByRole('option', { name: 'Upper lower' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect((screen.getByRole('combobox', { name: 'Split' }) as HTMLInputElement).value).toBe('Upper lower');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onValid.mock.calls[0]?.[0]).toEqual({ split: 'ul' }));
  });
});
