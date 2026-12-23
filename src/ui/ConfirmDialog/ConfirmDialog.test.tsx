import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../noAnimation';
import { layers, layersAre } from '../useBackToClose/layers';
import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';

beforeAll(stubNoAnimation);

afterEach(async () => {
  cleanup();
  await layersAre(0);
});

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

  it('cancels on the system Back, and leaves no history layer behind', async () => {
    const { onCancel } = dialog();
    expect(layers()).toBe(1);
    await act(async () => {
      history.back();
    });
    await waitFor(() => expect(onCancel).toHaveBeenCalledOnce());
    await layersAre(0);
  });

  it('leaves Back alone with closeOnBack off', () => {
    dialog({ closeOnBack: false });
    expect(layers()).toBe(0);
  });
});
