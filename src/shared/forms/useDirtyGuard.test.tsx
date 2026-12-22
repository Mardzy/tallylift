import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { trackHistory } from './historyGuard';
import { useDirtyGuard } from './useDirtyGuard';

const settle = () => new Promise(done => setTimeout(done, 80));

/**
 * Follow a link: a new history entry with no state (jsdom sends the event itself). jsdom keeps the old entry's state on
 * `location.hash = ...`, which no browser does, so the new entry is made by hand. Real clicks run in e2e/dirty-guard.spec.ts.
 */
async function go(hash: string) {
  await act(async () => {
    history.pushState(null, '', hash);
    await settle();
  });
}

async function back() {
  await act(async () => {
    history.back();
    await settle();
  });
}

beforeEach(async () => {
  trackHistory(); // the app does this at start, so every entry it visits is numbered
  await go('#/today');
  await go('#/profile/edit');
});
afterEach(cleanup);

describe('useDirtyGuard', () => {
  it('lets an unchanged form leave silently', async () => {
    const { result } = renderHook(() => useDirtyGuard(false));
    await go('#/history');
    expect(location.hash).toBe('#/history');
    expect(result.current.prompting).toBe(false);
  });

  it('undoes a link away from a changed form and asks', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await go('#/history');
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.guard.prompting).toBe(true);
  });

  it('undoes Back and asks', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await back();
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.guard.prompting).toBe(true);
  });

  it('stays when the person keeps editing', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/history');
    act(() => result.current.stay());
    expect(result.current.prompting).toBe(false);
    expect(location.hash).toBe('#/profile/edit');
  });

  it('goes where the person was headed once they discard', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await go('#/history');
    await act(async () => {
      result.current.guard.leave();
      await settle();
    });
    expect(location.hash).toBe('#/history');
    expect(result.current.guard.prompting).toBe(false);
  });

  it('guards the next move too after a discard', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/history');
    await act(async () => {
      result.current.leave();
      await settle();
    });
    await go('#/today');
    expect(result.current.prompting).toBe(true);
  });

  it('leaves after a save in the same task as the form turning clean', async () => {
    const { result, rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    await act(async () => {
      rerender({ dirty: false });
      result.current.navigate('#/profile');
      await settle();
    });
    expect(location.hash).toBe('#/profile');
    expect(result.current.prompting).toBe(false);
  });

  it('leaves after an awaited save', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await act(async () => {
      await settle();
      result.current.navigate('#/profile');
      await settle();
    });
    expect(location.hash).toBe('#/profile');
    expect(result.current.prompting).toBe(false);
  });

  it('forgets a pending question when the form turns clean', async () => {
    const { result, rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    await go('#/history');
    expect(result.current.prompting).toBe(true);
    rerender({ dirty: false });
    rerender({ dirty: true });
    expect(result.current.prompting).toBe(false);
  });

  it('stops guarding once the form is no longer changed', async () => {
    const { rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    rerender({ dirty: false });
    await go('#/history');
    expect(location.hash).toBe('#/history');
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
