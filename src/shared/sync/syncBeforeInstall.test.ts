import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSyncBeforeInstall, syncBeforeInstall } from './syncBeforeInstall';

afterEach(() => {
  setSyncBeforeInstall(null);
  vi.useRealTimers();
});

describe('syncBeforeInstall', () => {
  it('does nothing when sync is off', async () => {
    await expect(syncBeforeInstall()).resolves.toBeUndefined();
  });

  it('waits for the push to finish', async () => {
    const order: string[] = [];
    setSyncBeforeInstall(async () => {
      await Promise.resolve();
      order.push('pushed');
    });
    await syncBeforeInstall();
    order.push('after');
    expect(order).toEqual(['pushed', 'after']);
  });

  it('reports when the push starts and ends, and not when nothing waits', async () => {
    const calls: boolean[] = [];
    setSyncBeforeInstall(async () => undefined);
    await syncBeforeInstall(undefined, p => calls.push(p));
    expect(calls).toEqual([true, false]);
    setSyncBeforeInstall(() => undefined);
    await syncBeforeInstall(undefined, p => calls.push(p));
    expect(calls).toEqual([true, false]);
  });

  it('carries on when the push fails', async () => {
    setSyncBeforeInstall(() => Promise.reject(new Error('offline')));
    await expect(syncBeforeInstall()).resolves.toBeUndefined();
  });

  it('carries on when the runner throws before it returns a promise', async () => {
    setSyncBeforeInstall(() => {
      throw new Error('boom');
    });
    await expect(syncBeforeInstall()).resolves.toBeUndefined();
  });

  it('carries on when the push is too slow', async () => {
    vi.useFakeTimers();
    setSyncBeforeInstall(() => new Promise<void>(() => undefined));
    const done = vi.fn();
    void syncBeforeInstall(1000).then(done);
    await vi.advanceTimersByTimeAsync(999);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalled();
  });
});
