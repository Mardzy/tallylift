import { beforeEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { checkAfterSync } from './checkAfterSync';
import { setUpdateState, useUpdateStore } from './useUpdateStore';

const NOW = new Date('2026-12-23T12:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() + ms);
const DAY = 24 * 60 * 60 * 1000;
const newer = () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])));
const fetchOf = (make: () => Response | Promise<Response>) => vi.fn(async () => make());
const ok = { ok: true };

beforeEach(() => {
  localStorage.clear();
  useUpdateStore.setState({ checkOnSync: true, lastAttemptAt: null, available: null });
});

describe('checkAfterSync', () => {
  it('checks after the first sync and keeps the newer release it finds', async () => {
    const fetchFn = fetchOf(newer);
    await checkAfterSync(ok, { fetchFn, now: () => NOW });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String((fetchFn.mock.calls as unknown[][])[0]![0])).toContain('https://api.github.com/');
    expect(useUpdateStore.getState()).toMatchObject({
      lastAttemptAt: NOW.toISOString(),
      available: { version: '99.0.0' },
    });
  });

  it('makes no second check inside 24 hours, and one after', async () => {
    const fetchFn = fetchOf(newer);
    await checkAfterSync(ok, { fetchFn, now: () => NOW });
    await checkAfterSync(ok, { fetchFn, now: () => at(DAY - 1) });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await checkAfterSync(ok, { fetchFn, now: () => at(DAY) });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('makes no check when the sync did not reach GitHub (offline or failed)', async () => {
    const fetchFn = fetchOf(newer);
    await checkAfterSync({ ok: false }, { fetchFn, now: () => NOW });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(useUpdateStore.getState().lastAttemptAt).toBeNull();
  });

  it('makes no check while the switch is off', async () => {
    setUpdateState({ checkOnSync: false });
    const fetchFn = fetchOf(newer);
    await checkAfterSync(ok, { fetchFn, now: () => NOW });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('on a rate limit shows no result and waits 24 hours', async () => {
    const fetchFn = fetchOf(() => new Response('', { status: 403 }));
    await checkAfterSync(ok, { fetchFn, now: () => NOW });
    expect(useUpdateStore.getState()).toMatchObject({ lastAttemptAt: NOW.toISOString(), available: null });
    await checkAfterSync(ok, { fetchFn, now: () => at(DAY - 1) });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('swallows a check that throws, and keeps the release it knew', async () => {
    setUpdateState({ available: { version: '98.0.0', url: 'https://github.com/Mardzy/tallylift/releases/' } });
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('offline'));
    await expect(checkAfterSync(ok, { fetchFn, now: () => NOW })).resolves.toBeUndefined();
    expect(useUpdateStore.getState().available?.version).toBe('98.0.0');
  });

  it('clears the release once the installed version is current', async () => {
    setUpdateState({ available: { version: '98.0.0', url: 'https://github.com/Mardzy/tallylift/releases/' } });
    await checkAfterSync(ok, { fetchFn: fetchOf(() => new Response('[]')), now: () => NOW });
    expect(useUpdateStore.getState().available).toBeNull();
  });
});
