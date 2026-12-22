import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDirtyGuard } from './useDirtyGuard';

beforeEach(() => {
  location.hash = '#/profile/edit';
});
afterEach(cleanup);

/** Move to a hash the way a link does, and let the hashchange arrive. */
async function go(hash: string) {
  await act(async () => {
    location.hash = hash;
    await new Promise(done => setTimeout(done, 0));
  });
}

describe('useDirtyGuard', () => {
  it('lets an unchanged form leave silently', async () => {
    const { result } = renderHook(() => useDirtyGuard(false));
    await go('#/today');
    expect(location.hash).toBe('#/today');
    expect(result.current.prompting).toBe(false);
  });

  it('undoes a move away from a changed form and asks', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/today');
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.prompting).toBe(true);
  });

  it('stays when the person keeps editing', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/today');
    act(() => result.current.stay());
    expect(result.current.prompting).toBe(false);
    expect(location.hash).toBe('#/profile/edit');
  });

  it('goes where the person was headed once they discard', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/today');
    await act(async () => {
      result.current.leave();
      await new Promise(done => setTimeout(done, 0));
    });
    expect(location.hash).toBe('#/today');
    expect(result.current.prompting).toBe(false);
  });

  it('stops guarding once the form is no longer changed', async () => {
    const { result, rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    rerender({ dirty: false });
    await go('#/today');
    expect(location.hash).toBe('#/today');
    expect(result.current.prompting).toBe(false);
  });

  it('asks the browser before the window closes only while changed', () => {
    const { rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closing()).toBe(true);
    rerender({ dirty: false });
    expect(closing()).toBe(false);
  });
});
