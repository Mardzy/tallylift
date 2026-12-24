import { describe, expect, it, vi } from 'vitest';
import type { AndroidInstallApi, DownloadProgress } from '../../../lib/releases';
import { createAndroidUpdateStore } from './androidUpdateStore';

function api(over: Partial<AndroidInstallApi> = {}): AndroidInstallApi {
  return {
    canInstallUnknownApps: vi.fn().mockResolvedValue(true),
    download: vi.fn().mockResolvedValue(undefined),
    install: vi.fn().mockResolvedValue(undefined),
    openSettings: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
}

const settle = () => new Promise(r => setTimeout(r, 0));

/** An api whose download waits until `finish` is called, and lets the test send progress. */
function slowApi() {
  const h = { report: (() => undefined) as (p: DownloadProgress) => void, finish: () => undefined as void };
  const a = api({
    download: vi.fn(
      (_u, _v, on) =>
        new Promise<void>(resolve => {
          h.report = on;
          h.finish = () => resolve();
        }),
    ),
  });
  return { a, h };
}

describe('createAndroidUpdateStore', () => {
  it('starts idle with no error', () => {
    expect(createAndroidUpdateStore(api()).getSnapshot()).toEqual({
      step: 'idle',
      progress: { received: 0, total: 0 },
      error: null,
    });
  });

  it('follows the plugin phases, ends in done and notifies listeners', async () => {
    const { a, h } = slowApi();
    const store = createAndroidUpdateStore(a);
    const listener = vi.fn();
    store.subscribe(listener);
    store.start('1.2.3');
    expect(store.getSnapshot().step).toBe('downloading');
    await settle();
    h.report({ phase: 'downloading', received: 50, total: 200 });
    expect(store.getSnapshot()).toMatchObject({ step: 'downloading', progress: { received: 50, total: 200 } });
    h.report({ phase: 'verifying', received: 200, total: 200 });
    expect(store.getSnapshot().step).toBe('verifying');
    h.finish();
    await settle();
    expect(store.getSnapshot().step).toBe('done');
    expect(a.install).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalled();
  });

  it('shows syncing while the push runs, then installing', async () => {
    const seen: string[] = [];
    const store = createAndroidUpdateStore(
      api({
        install: vi.fn(async (onSyncing: (s: boolean) => void) => {
          onSyncing(true);
          seen.push(store.getSnapshot().step);
          onSyncing(false);
          seen.push(store.getSnapshot().step);
        }),
      }),
    );
    store.start('1.2.3');
    await settle();
    expect(seen).toEqual(['syncing', 'installing']);
  });

  it('says installing once the download is over, even if the last message was verifying', async () => {
    let seenDuringInstall = '';
    const store = createAndroidUpdateStore(
      api({
        download: vi.fn(async (_u, _v, on) => on({ phase: 'verifying', received: 9, total: 9 })),
        install: vi.fn(async () => {
          seenDuringInstall = store.getSnapshot().step;
        }),
      }),
    );
    store.start('1.2.3');
    await settle();
    expect(seenDuringInstall).toBe('installing');
  });

  it('ignores a second start while one is running', async () => {
    const { a, h } = slowApi();
    const store = createAndroidUpdateStore(a);
    store.start('1.2.3');
    store.start('1.2.3');
    await settle();
    h.finish();
    await settle();
    expect(a.download).toHaveBeenCalledOnce();
  });

  it('keeps running and keeps its progress when nobody is subscribed (the screen was left)', async () => {
    const { a, h } = slowApi();
    const store = createAndroidUpdateStore(a);
    const unsubscribe = store.subscribe(() => undefined);
    store.start('1.2.3');
    await settle();
    unsubscribe();
    h.report({ phase: 'downloading', received: 80, total: 100 });
    store.start('1.2.3'); // a tap after coming back is ignored, not ERR_BUSY
    expect(store.getSnapshot()).toMatchObject({ step: 'downloading', progress: { received: 80, total: 100 } });
    expect(a.download).toHaveBeenCalledOnce();
  });

  it('reports the error code, then clears it on the next try', async () => {
    const can = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const a = api({ canInstallUnknownApps: can });
    const store = createAndroidUpdateStore(a);
    store.start('1.2.3');
    await settle();
    expect(store.getSnapshot()).toMatchObject({ step: 'idle', error: 'permission' });
    store.start('1.2.3');
    expect(store.getSnapshot().error).toBeNull();
    await settle();
    expect(a.install).toHaveBeenCalledOnce();
    expect(store.getSnapshot().step).toBe('done');
  });

  it('opens the Android settings page, and ignores a failure to open it', async () => {
    const a = api({ openSettings: vi.fn().mockRejectedValue('x') });
    createAndroidUpdateStore(a).openSettings();
    await settle();
    expect(a.openSettings).toHaveBeenCalledOnce();
  });

  it('reset goes back to idle', async () => {
    const store = createAndroidUpdateStore(api({ install: vi.fn().mockRejectedValue('ERR_OFFLINE') }));
    store.start('1.2.3');
    await settle();
    expect(store.getSnapshot().error).toBe('offline');
    store.reset();
    expect(store.getSnapshot().error).toBeNull();
  });

  it('ignores a progress message that arrives after its run failed', async () => {
    const { a, h } = slowApi();
    const store = createAndroidUpdateStore(a);
    store.start('1.2.3');
    await settle();
    const late = h.report;
    (a.download as ReturnType<typeof vi.fn>).mockRejectedValueOnce('ERR_HASH_MISMATCH');
    store.reset();
    store.start('1.2.3');
    await settle();
    expect(store.getSnapshot()).toMatchObject({ step: 'idle', error: 'unverified' });
    late({ phase: 'verifying', received: 1, total: 1 }); // from the run before
    expect(store.getSnapshot()).toMatchObject({ step: 'idle', error: 'unverified' });
    store.start('1.2.3');
    expect(store.getSnapshot().step).toBe('downloading');
  });

  it('ignores progress after its own run has ended', async () => {
    let report!: (p: DownloadProgress) => void;
    const store = createAndroidUpdateStore(
      api({
        download: vi.fn(async (_u, _v, on) => {
          report = on;
          throw 'ERR_HASH_MISMATCH';
        }),
      }),
    );
    store.start('1.2.3');
    await settle();
    report({ phase: 'verifying', received: 1, total: 1 });
    expect(store.getSnapshot()).toMatchObject({ step: 'idle', error: 'unverified' });
  });

  it('clearFinished forgets an error or done, but not a run in progress', async () => {
    const { a } = slowApi();
    const store = createAndroidUpdateStore(a);
    store.start('1.2.3');
    store.clearFinished();
    expect(store.getSnapshot().step).toBe('downloading');
    const failed = createAndroidUpdateStore(api({ install: vi.fn().mockRejectedValue('ERR_OFFLINE') }));
    failed.start('1.2.3');
    await settle();
    expect(failed.getSnapshot().error).toBe('offline');
    failed.clearFinished();
    expect(failed.getSnapshot().error).toBeNull();
  });
});
