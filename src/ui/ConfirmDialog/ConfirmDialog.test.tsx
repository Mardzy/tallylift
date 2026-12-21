import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../noAnimation';
import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';

beforeAll(stubNoAnimation);

afterEach(cleanup);

const dialog = (props: Partial<ConfirmDialogProps> = {}) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <FluentProvider theme={webLightTheme}>
      <ConfirmDialog
        open
        title="Delete set?"
        text="This removes the set from today."
        cancelLabel="Cancel"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      />
    </FluentProvider>,
  );
  return { onConfirm, onCancel };
};

describe('ConfirmDialog', () => {
  it('is a dialog named by its title with exactly two buttons', () => {
    dialog();
    const box = screen.getByRole('dialog', { name: 'Delete set?' });
    expect(within(box).getAllByRole('button')).toHaveLength(2);
    expect(within(box).getByText('This removes the set from today.')).toBeTruthy();
  });

  it('confirms and cancels', () => {
    const { onConfirm, onCancel } = dialog();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('shows nothing when closed', () => {
    dialog({ open: false });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('marks a danger confirm with an icon and its own look', () => {
    dialog({ danger: true });
    const confirm = screen.getByRole('button', { name: 'Delete' });
    expect(confirm.querySelector('svg')).not.toBeNull();
  });
});
