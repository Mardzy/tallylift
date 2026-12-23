import { act, cleanup, render, waitFor } from '@testing-library/react';
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layers, layersAre } from './layers';
import { useBackToClose } from './useBackToClose';

function Overlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useBackToClose(open, onClose);
  return null;
}

/** How many layers of history the overlays hold right now: the page itself is 0. */
const back = () =>
  act(async () => {
    history.back();
  });

afterEach(async () => {
  cleanup();
  await layersAre(0);
});

describe('useBackToClose', () => {
  it('closes the overlay on Back, and the layer is gone afterwards', async () => {
    const onClose = vi.fn();
    render(<Overlay open onClose={onClose} />);
    expect(layers()).toBe(1);
    await back();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    await layersAre(0);
  });

  it('removes its layer when closed another way', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    rerender(<Overlay open={false} onClose={onClose} />);
    await layersAre(0);
    expect(onClose).not.toHaveBeenCalled();
    // A later Back is not swallowed by a leftover layer.
    const other = vi.fn();
    render(<Overlay open onClose={other} />);
    await back();
    await waitFor(() => expect(other).toHaveBeenCalledTimes(1));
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
    expect(layers()).toBe(2);
    await back();
    await waitFor(() => expect(upper).toHaveBeenCalledTimes(1));
    expect(lower).not.toHaveBeenCalled();
    await back();
    await waitFor(() => expect(lower).toHaveBeenCalledTimes(1));
  });

  it('leaves no layer when stacked overlays close together', async () => {
    const { rerender } = render(
      <>
        <Overlay open onClose={vi.fn()} />
        <Overlay open onClose={vi.fn()} />
      </>,
    );
    rerender(
      <>
        <Overlay open={false} onClose={vi.fn()} />
        <Overlay open={false} onClose={vi.fn()} />
      </>,
    );
    await layersAre(0);
  });

  it('leaves no layer when the lower overlay closes under an open one (hand-over)', async () => {
    const upper = vi.fn();
    const { rerender } = render(
      <>
        <Overlay open onClose={vi.fn()} />
        <Overlay open={false} onClose={upper} />
      </>,
    );
    rerender(
      <>
        <Overlay open={false} onClose={vi.fn()} />
        <Overlay open onClose={upper} />
      </>,
    );
    await layersAre(1);
    // One Back closes the overlay that is open now, and nothing is left behind.
    await back();
    await waitFor(() => expect(upper).toHaveBeenCalledTimes(1));
    await layersAre(0);
  });

  it('keeps its layer when it reopens right after closing, while the undo is still on its way', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    rerender(<Overlay open={false} onClose={onClose} />);
    // Past the task that starts the undo, before its popstate.
    await act(async () => new Promise(resolve => setTimeout(resolve, 1)));
    rerender(<Overlay open onClose={onClose} />);
    await layersAre(1);
    await back();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    await layersAre(0);
  });

  it('keeps exactly one layer under StrictMode, and Back closes once', async () => {
    const onClose = vi.fn();
    render(
      <React.StrictMode>
        <Overlay open onClose={onClose} />
      </React.StrictMode>,
    );
    await layersAre(1);
    await back();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    await layersAre(0);
  });

  it('forgets its layers when a Back lands on another page, and does not close the overlay', async () => {
    location.hash = '#/p';
    await waitFor(() => expect(location.hash).toBe('#/p'));
    history.replaceState(null, ''); // jsdom keeps the old state on a hash change, browsers do not
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    await layersAre(1);
    await act(async () => {
      history.go(-2); // past the page the layer sits on
    });
    await waitFor(() => expect(location.hash).toBe(''));
    expect(onClose).not.toHaveBeenCalled();
    rerender(<Overlay open={false} onClose={onClose} />);
    await layersAre(0);
  });

  it('does not undo a move made after the overlay opened', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    location.hash = '#/elsewhere';
    await waitFor(() => expect(location.hash).toBe('#/elsewhere'));
    rerender(<Overlay open={false} onClose={onClose} />);
    // Give a wrongly issued history.back() time to land.
    await act(async () => new Promise(resolve => setTimeout(resolve, 50)));
    expect(location.hash).toBe('#/elsewhere');
    // jsdom keeps the old state on a hash change, which browsers do not.
    history.replaceState(null, '');
  });
});
