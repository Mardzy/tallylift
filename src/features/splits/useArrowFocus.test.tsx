import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useArrowFocus } from './useArrowFocus';

afterEach(cleanup);

/** Press an arrow of the row at index 1, then move the row to `to` with `disabled` arrows as the list would. */
function press(by: 'up' | 'down', to: number, disabled: boolean) {
  const move = vi.fn();
  const view = renderHook(({ index }) => useArrowFocus(index, move), { initialProps: { index: 1 } });
  const up = document.body.appendChild(document.createElement('button'));
  const down = document.body.appendChild(document.createElement('button'));
  view.result.current.upRef.current = up;
  view.result.current.downRef.current = down;
  act(() => view.result.current[by]());
  (by === 'up' ? up : down).disabled = disabled;
  view.rerender({ index: to });
  expect(move).toHaveBeenCalledWith(1, by === 'up' ? -1 : 1);
  return { up, down };
}

describe('useArrowFocus', () => {
  it('stays on the pressed arrow while it can still be pressed', () => {
    const { down } = press('down', 2, false);
    expect(document.activeElement).toBe(down);
  });

  it('goes to the other arrow at the top (#928)', () => {
    const { down } = press('up', 0, true);
    expect(document.activeElement).toBe(down);
  });
});
