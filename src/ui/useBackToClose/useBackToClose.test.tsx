import { act, cleanup, render, waitFor } from '@testing-library/react';
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layers, layersAre } from './layers';
import { followFromOverlay, leaveOverlay, useBackToClose } from './useBackToClose';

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
    history.replaceState(null, '', location.pathname + location.search); // and leave the URL as it was
  });

  it('ignores a layer left behind by an earlier page: the next overlay closes on the first Back', async () => {
    const first = vi.fn();
    const { rerender } = render(<Overlay open onClose={first} />);
    location.hash = '#/b'; // a link inside the overlay
    await waitFor(() => expect(location.hash).toBe('#/b'));
    history.replaceState(null, ''); // jsdom keeps the old state on a hash change, browsers do not
    rerender(<Overlay open={false} onClose={first} />);
    await act(async () => new Promise(resolve => setTimeout(resolve, 5)));
    // Back from #/b lands on the layer the first overlay left behind.
    await act(async () => {
      history.back();
    });
    await waitFor(() => expect(location.hash).toBe(''));
    const second = vi.fn();
    render(<Overlay open onClose={second} />);
    await layersAre(1);
    await back();
    await waitFor(() => expect(second).toHaveBeenCalledTimes(1));
    expect(first).not.toHaveBeenCalled();
    // The layer the first overlay left behind is below us in jsdom's history; leave a clean state for the next test.
    history.replaceState(null, '');
  });

  it('ignores a layer that Forward brings back after its overlay closed: the next overlay closes on the first Back', async () => {
    const { rerender } = render(<Overlay open onClose={vi.fn()} />);
    rerender(<Overlay open={false} onClose={vi.fn()} />);
    await layersAre(0);
    await act(async () => {
      history.forward();
    });
    // Forward lands on the closed layer; jsdom, like a browser, keeps it as the current entry.
    await waitFor(() => expect(history.state?.tallyliftOverlay).toBe(1));
    const next = vi.fn();
    render(<Overlay open onClose={next} />);
    await layersAre(1);
    await back();
    await waitFor(() => expect(next).toHaveBeenCalledTimes(1));
    history.replaceState(null, '');
  });

  it('ignores a pop onto a layer that is not on the stack (Forward onto a closed one)', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    const state = history.state;
    history.replaceState({ ...state, tallyliftOverlay: 3 }, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
    history.replaceState(state, '');
    expect(onClose).not.toHaveBeenCalled();
    rerender(<Overlay open={false} onClose={onClose} />);
    await layersAre(0);
  });

  describe('when the browser is slow to undo', () => {
    const slowGo = () => {
      const go = history.go.bind(history);
      return vi.spyOn(history, 'go').mockImplementation(delta => void setTimeout(() => go(delta), 40));
    };

    afterEach(() => vi.restoreAllMocks());

    it('pushes the layer of an overlay that opens while the undo is on its way, once it landed', async () => {
      const onClose = vi.fn();
      const spy = slowGo();
      const { rerender } = render(<Overlay open onClose={onClose} />);
      const entries = history.length;
      rerender(<Overlay open={false} onClose={onClose} />);
      await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
      rerender(<Overlay open onClose={onClose} />);
      // The undo lands, then the new overlay's layer is pushed.
      await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
      await new Promise(resolve => setTimeout(resolve, 80));
      await layersAre(1);
      // Pushed after the undo landed, not before: no extra entry is left in history.
      expect(history.length).toBe(entries);
      await back();
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      await layersAre(0);
    });

    it('leaves no layer behind when it is asked during the undo of another: the move waits and looks again', async () => {
      location.hash = '#/a';
      const spy = slowGo();
      function Both({ dialog }: { dialog: boolean }) {
        useBackToClose(true, vi.fn(), 1);
        useBackToClose(dialog, vi.fn());
        return null;
      }
      const { rerender, unmount } = render(<Both dialog />);
      await layersAre(2);
      rerender(<Both dialog={false} />);
      await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
      let heldWhenMoving = -1;
      leaveOverlay(() => {
        heldWhenMoving = layers();
        location.hash = '#/b';
      });
      expect(location.hash).toBe('#/a');
      await waitFor(() => expect(location.hash).toBe('#/b'));
      // The step's layer was given up too before the move, not carried to the new page.
      expect(heldWhenMoving).toBe(0);
      await layersAre(0);
      unmount();
      await act(async () => history.back());
      await waitFor(() => expect(location.hash).toBe('#/a'));
      // Back from the new page is the old page itself, not the step's layer left behind.
      expect(layers()).toBe(0);
    });

    it('removes the layer of an overlay that closes during the undo of another', async () => {
      const spy = slowGo();
      const { rerender } = render(
        <>
          <Overlay open onClose={vi.fn()} />
          <Overlay open onClose={vi.fn()} />
        </>,
      );
      rerender(
        <>
          <Overlay open={false} onClose={vi.fn()} />
          <Overlay open onClose={vi.fn()} />
        </>,
      );
      await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
      rerender(
        <>
          <Overlay open={false} onClose={vi.fn()} />
          <Overlay open={false} onClose={vi.fn()} />
        </>,
      );
      await layersAre(0);
      await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
      await layersAre(0);
    });
  });
});

describe('useBackToClose with a layer', () => {
  it('takes a fresh layer for each value, so Back goes one step at a time', async () => {
    const onClose = vi.fn();
    function Steps({ step }: { step: number }) {
      useBackToClose(step > 0, () => onClose(step), step);
      return null;
    }
    const { rerender } = render(<Steps step={2} />);
    rerender(<Steps step={3} />);
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(onClose).toHaveBeenCalledWith(3));
    rerender(<Steps step={2} />);
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
    rerender(<Steps step={0} />);
    await layersAre(0);
  });
});

describe('leaveOverlay', () => {
  it('runs the move at once when no overlay is open', () => {
    const go = vi.fn();
    leaveOverlay(go);
    expect(go).toHaveBeenCalledOnce();
  });

  it('gives up the layer before the move, so the page it leads to is one Back from the old one', async () => {
    location.hash = '#/a';
    const onClose = vi.fn();
    const { rerender } = render(<Overlay open onClose={onClose} />);
    await layersAre(1);
    rerender(<Overlay open={false} onClose={onClose} />);
    leaveOverlay(() => void (location.hash = '#/b'));
    await waitFor(() => expect(location.hash).toBe('#/b'));
    await layersAre(0);
    await act(async () => history.back());
    await waitFor(() => expect(location.hash).toBe('#/a'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps a layer held across StrictMode when the layer changes', async () => {
    const onClose = vi.fn();
    function Steps({ step }: { step: number }) {
      useBackToClose(step > 0, () => onClose(step), step);
      return null;
    }
    const { rerender } = render(
      <React.StrictMode>
        <Steps step={1} />
      </React.StrictMode>,
    );
    rerender(
      <React.StrictMode>
        <Steps step={2} />
      </React.StrictMode>,
    );
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(onClose).toHaveBeenCalledWith(2));
  });
});

describe('leaveOverlay with nested overlays', () => {
  it('gives up every layer, so Back after the move is one press', async () => {
    location.hash = '#/a';
    function Both() {
      useBackToClose(true, vi.fn(), 2);
      useBackToClose(true, vi.fn());
      return null;
    }
    const { unmount } = render(<Both />);
    await layersAre(2);
    leaveOverlay(() => void (location.hash = '#/b'));
    await waitFor(() => expect(location.hash).toBe('#/b'));
    await layersAre(0);
    unmount();
    await act(async () => history.back());
    await waitFor(() => expect(location.hash).toBe('#/a'));
  });
});

describe('followFromOverlay', () => {
  const click = (init: Partial<React.MouseEvent>) =>
    ({
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      preventDefault: vi.fn(),
      ...init,
    }) as unknown as React.MouseEvent;

  it('follows a plain click and leaves modified or non-main clicks to the browser', () => {
    const go = vi.fn();
    const plain = click({});
    followFromOverlay(plain, go);
    expect(plain.preventDefault).toHaveBeenCalledOnce();
    expect(go).toHaveBeenCalledOnce();
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      const e = click(init);
      followFromOverlay(e, go);
      expect(e.preventDefault).not.toHaveBeenCalled();
    }
    expect(go).toHaveBeenCalledOnce();
  });
});
