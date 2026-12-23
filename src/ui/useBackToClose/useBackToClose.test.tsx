import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBackToClose } from './useBackToClose';

function Overlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useBackToClose(open, onClose);
  return null;
}

const back = async () => {
  await act(async () => {
    history.back();
    await new Promise(resolve => setTimeout(resolve, 20));
  });
};

afterEach(async () => {
  cleanup();
  await act(async () => new Promise(resolve => setTimeout(resolve, 10)));
});

describe('useBackToClose', () => {
  it('closes the overlay on Back and stays on the page', async () => {
    const before = history.length;
    const onClose = vi.fn();
    render(<Overlay open onClose={onClose} />);
    expect(history.length).toBe(before + 1);
    await back();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('removes its history entry when closed another way', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    const open = history.state;
    rerender(<Overlay open={false} onClose={onClose} />);
    await waitFor(() => expect(history.state).not.toEqual(open));
    await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
    expect(onClose).not.toHaveBeenCalled();
    // A later Back is not swallowed by a leftover entry.
    const other = vi.fn();
    render(<Overlay open onClose={other} />);
    await back();
    expect(other).toHaveBeenCalledTimes(1);
  });

  it('closes stacked overlays one at a time, top first', async () => {
    const lower = vi.fn();
    const upper = vi.fn();
    render(
      <>
        <Overlay open onClose={lower} />
        <Overlay open onClose={upper} />
      </>,
    );
    await back();
    expect(upper).toHaveBeenCalledTimes(1);
    expect(lower).not.toHaveBeenCalled();
    await back();
    expect(lower).toHaveBeenCalledTimes(1);
  });

  it('does not undo a move made after the overlay opened', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    location.hash = '#/elsewhere';
    // jsdom applies a hash change in a later task; browsers do it at once.
    await waitFor(() => expect(location.hash).toBe('#/elsewhere'));
    rerender(<Overlay open={false} onClose={onClose} />);
    await act(async () => new Promise(resolve => setTimeout(resolve, 30)));
    expect(location.hash).toBe('#/elsewhere');
    location.hash = '';
  });
});
