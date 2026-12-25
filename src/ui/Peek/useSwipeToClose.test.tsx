import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SWIPE_DISTANCE, useSwipeToClose } from './useSwipeToClose';

afterEach(cleanup);

function Surface({ onClose }: { onClose: () => void }) {
  const swipe = useSwipeToClose(onClose);
  return (
    <div data-testid="surface" {...swipe}>
      <div data-testid="inner">text</div>
    </div>
  );
}

const point = (x: number, y: number) => ({
  touches: [{ clientX: x, clientY: y }],
  changedTouches: [{ clientX: x, clientY: y }],
});

function drag(to: [number, number], target = 'surface') {
  const node = screen.getByTestId(target);
  fireEvent.touchStart(node, point(200, 200));
  fireEvent.touchEnd(node, point(...to));
}

describe('useSwipeToClose', () => {
  it('closes on a swipe down and on a swipe left', () => {
    const onClose = vi.fn();
    render(<Surface onClose={onClose} />);
    drag([205, 200 + SWIPE_DISTANCE]);
    drag([200 - SWIPE_DISTANCE, 195]);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('ignores a short drag, a swipe up or right, and a mostly diagonal one', () => {
    const onClose = vi.fn();
    render(<Surface onClose={onClose} />);
    drag([200, 200 + SWIPE_DISTANCE - 1]);
    drag([200, 100]);
    drag([200 + 200, 200]);
    drag([200 - 120, 200 + 100]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not close on a swipe down while content inside is scrolled', () => {
    const onClose = vi.fn();
    render(<Surface onClose={onClose} />);
    Object.defineProperty(screen.getByTestId('inner'), 'scrollTop', { value: 40 });
    drag([200, 300], 'inner');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores a second finger and a cancelled touch', () => {
    const onClose = vi.fn();
    render(<Surface onClose={onClose} />);
    const node = screen.getByTestId('surface');
    fireEvent.touchStart(node, {
      touches: [
        { clientX: 1, clientY: 1 },
        { clientX: 2, clientY: 2 },
      ],
    });
    fireEvent.touchEnd(node, point(1, 300));
    fireEvent.touchStart(node, point(200, 200));
    fireEvent.touchCancel(node);
    fireEvent.touchEnd(node, point(200, 400));
    expect(onClose).not.toHaveBeenCalled();
  });
});
