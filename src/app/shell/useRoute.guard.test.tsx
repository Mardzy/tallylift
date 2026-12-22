import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDirtyGuard } from '../../shared/forms';
import { useRoute } from './useRoute';

const settle = () => new Promise(done => setTimeout(done, 80));

/** A link: a new entry with no state (jsdom sends the event itself; it keeps the old entry's state on `location.hash = ...`). */
async function link(hash: string) {
  await act(async () => {
    history.pushState(null, '', hash);
    await settle();
  });
}

beforeEach(async () => {
  await act(async () => {
    history.pushState(null, '', '#/today');
    await settle();
  });
  await link('#/profile/edit');
});
afterEach(cleanup);

const mount = (dirty: boolean) => renderHook(() => ({ guard: useDirtyGuard(dirty), route: useRoute() }));

describe('useRoute with a changed form', () => {
  it('does not follow a link the guard undoes', async () => {
    const { result } = mount(true);
    await link('#/history');
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.guard.prompting).toBe(true);
    expect(result.current.route.route).toBe('profile/edit');
  });

  it('does not follow Back the guard undoes', async () => {
    const { result } = mount(true);
    await act(async () => {
      history.back();
      await settle();
    });
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.route.route).toBe('profile/edit');
  });

  it('follows the move once the person discards', async () => {
    const { result } = mount(true);
    await link('#/history');
    await act(async () => {
      result.current.guard.leave();
      await settle();
    });
    expect(result.current.route.route).toBe('history');
    expect(location.hash).toBe('#/history');
  });

  it('follows a link freely when the form is unchanged', async () => {
    const { result } = mount(false);
    await link('#/history');
    expect(result.current.route.route).toBe('history');
  });
});
