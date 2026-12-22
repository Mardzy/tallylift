import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { renderField, themes } from './renderField';
import { SwitchField } from './SwitchField';

afterEach(cleanup);

const schema = z.object({ left: z.boolean() });

describe.each(themes)('SwitchField (%s)', (_, theme) => {
  it('is named by its label and holds a boolean', async () => {
    const onValid = vi.fn();
    renderField(
      {
        schema,
        defaults: { left: false },
        onValid,
        children: control => <SwitchField control={control} name="left" label="Left-handed" />,
      },
      theme,
    );
    const toggle = screen.getByRole('switch', { name: 'Left-handed' }) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onValid.mock.calls[0]?.[0]).toEqual({ left: true }));
  });
});
