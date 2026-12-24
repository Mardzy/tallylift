import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { stubNoAnimation } from '../../ui/noAnimation';
import { setSyncBeforeInstall } from '../../shared/sync';
import { appAndroidUpdateStore } from '../../shared/android-update/useAndroidUpdateState';
import { AboutScreen } from './AboutScreen';
import { androidUpdateStrings as t } from './strings';

const core = vi.hoisted(() => ({
  invoke: vi.fn(),
  channel: { current: null as null | { onmessage: (m: unknown) => void } },
}));
vi.mock('@tauri-apps/api/core', () => ({
  invoke: core.invoke,
  isTauri: () => true,
  Channel: class {
    onmessage: (m: unknown) => void = () => undefined;
    constructor() {
      core.channel.current = this;
    }
  },
}));

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

/** The plugin, with each command's answer set per test. `download` may be left pending. */
function plugin(over: Record<string, () => unknown> = {}) {
  core.invoke.mockImplementation(async (cmd: string) => {
    const name = cmd.split('|')[1] ?? '';
    const answer = over[name];
    if (answer) return answer();
    return name === 'can_install_unknown_apps' ? { allowed: true } : undefined;
  });
}

beforeEach(() => {
  stubNoAnimation();
  (window as unknown as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__ = {};
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ANDROID);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])), { status: 200 })),
  );
  core.invoke.mockReset();
  core.channel.current = null;
  appAndroidUpdateStore.reset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as { __TAURI_INTERNALS__?: object }).__TAURI_INTERNALS__;
});

function renderAbout() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AboutScreen back={null} />
    </QueryClientProvider>,
  );
}

async function findNewer() {
  const view = renderAbout();
  await checkAgain();
  return view;
}

async function checkAgain() {
  fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
  await screen.findByText('Version 99.0.0 is available');
}

const never = () => new Promise(() => undefined);

describe('Update now on Android', () => {
  it('downloads the release APK, then asks Android to install it', async () => {
    plugin();
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await vi.waitFor(() => expect(core.invoke).toHaveBeenCalledWith('plugin:update-install|install_update'));
    expect(core.invoke).toHaveBeenCalledWith(
      'plugin:update-install|download_update',
      expect.objectContaining({
        version: '99.0.0',
        url: 'https://github.com/Mardzy/tallylift/releases/download/v99.0.0/TallyLift-99.0.0.apk',
        onProgress: core.channel.current,
      }),
    );
    expect(await screen.findByRole('button', { name: t.done })).toHaveProperty('disabled', true);
  });

  it('says so while waiting changes go to GitHub first, then waits for Android', async () => {
    let finishPush!: () => void;
    setSyncBeforeInstall(() => new Promise<void>(r => (finishPush = r)));
    plugin();
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    expect(await screen.findByRole('button', { name: t.syncing })).toHaveProperty('disabled', true);
    expect(core.invoke).not.toHaveBeenCalledWith('plugin:update-install|install_update');
    await act(async () => finishPush());
    expect(await screen.findByRole('button', { name: t.done })).toBeTruthy();
    setSyncBeforeInstall(null);
  });

  it('shows the download progress, and an indeterminate bar when the length is unknown', async () => {
    plugin({ download_update: never });
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await vi.waitFor(() => expect(core.channel.current).not.toBeNull());
    expect(screen.getByRole('button', { name: t.downloading })).toHaveProperty('disabled', true);
    act(() => core.channel.current?.onmessage({ phase: 'downloading', received: 5_000_000, total: 20_000_000 }));
    const bar = screen.getByRole('progressbar', { name: t.progressLabel });
    expect(bar.getAttribute('aria-valuenow')).toBe('5000000');
    expect(bar.getAttribute('aria-valuemax')).toBe('20000000');
    expect(bar.getAttribute('aria-valuetext')).toBe('Downloading 5.0 of 20.0 MB');
    expect(bar.closest('[aria-live="off"]')).not.toBeNull();
    act(() => core.channel.current?.onmessage({ phase: 'downloading', received: 5_000_000, total: 0 }));
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBeNull();
    act(() => core.channel.current?.onmessage({ phase: 'verifying', received: 20_000_000, total: 20_000_000 }));
    expect(screen.getByRole('button', { name: t.verifying })).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('keeps Update now beside Open settings, and installs after the switch is turned on', async () => {
    let allowed = false;
    plugin({ can_install_unknown_apps: () => ({ allowed }) });
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    expect(await screen.findByText(t.permission)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.update })).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('button', { name: t.openSettings }));
    expect(core.invoke).toHaveBeenCalledWith('plugin:update-install|open_install_settings');
    expect(core.invoke).not.toHaveBeenCalledWith('plugin:update-install|download_update', expect.anything());
    allowed = true;
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await vi.waitFor(() => expect(core.invoke).toHaveBeenCalledWith('plugin:update-install|install_update'));
    expect(screen.queryByText(t.permission)).toBeNull();
    expect(screen.queryByRole('button', { name: t.openSettings })).toBeNull();
  });

  const messages: [string, string, boolean][] = [
    ['ERR_OFFLINE', t.offline, false],
    ['ERR_CHECKSUM_MISSING', t.unpublished, true],
    ['ERR_TOO_LARGE', t.tooLarge, true],
    ['ERR_BUSY', t.busy, false],
    ['ERR_INSTALL_CANCELLED', t.cancelled, false],
    ['ERR_VERSION_NOT_NEWER', t.notNewer, false],
    ['ERR_CERT_MISMATCH', t.wrongSigner, true],
    ['ERR_HASH_MISMATCH', t.unverified, true],
    ['ERR_INSTALL_FAILED', t.failed, true],
    ['ERR_SOMETHING_NEW', t.failed, true],
  ];
  it.each(messages)('%s says its own message (release-page link: %s)', async (code, text, link) => {
    plugin({ download_update: () => Promise.reject(code) });
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    expect(await screen.findByText(text)).toBeTruthy();
    // The "available" bar always has the link when no Update now error is shown; count the extra one in the error bar.
    expect(screen.queryAllByRole('link', { name: 'Open release page' }).length).toBe(link ? 1 : 0);
  });

  it('a declined Android prompt leaves Update now usable', async () => {
    plugin({ install_update: () => Promise.reject('ERR_INSTALL_CANCELLED') });
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await screen.findByText(t.cancelled);
    expect(screen.getByRole('button', { name: t.update })).toHaveProperty('disabled', false);
  });

  it('keeps the progress when About is left and opened again mid-download', async () => {
    plugin({ download_update: never });
    const first = await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await vi.waitFor(() => expect(core.channel.current).not.toBeNull());
    first.unmount();
    act(() => core.channel.current?.onmessage({ phase: 'downloading', received: 1, total: 4 }));
    renderAbout();
    await checkAgain();
    expect(screen.getByRole('button', { name: t.downloading })).toHaveProperty('disabled', true);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1');
    expect(core.invoke.mock.calls.filter(c => String(c[0]).endsWith('download_update'))).toHaveLength(1);
  });

  it('is not offered on desktop or in a browser: only the release link', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(MAC);
    plugin();
    await findNewer();
    expect(screen.queryByRole('button', { name: t.update })).toBeNull();
    delete (window as unknown as { __TAURI_INTERNALS__?: object }).__TAURI_INTERNALS__;
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ANDROID);
    cleanup();
    await findNewer();
    expect(screen.queryByRole('button', { name: t.update })).toBeNull();
    expect(screen.getByRole('link', { name: 'Open release page' })).toBeTruthy();
  });

  it('does not show an old error on a later visit', async () => {
    plugin({ download_update: () => Promise.reject('ERR_HASH_MISMATCH') });
    const first = await findNewer();
    fireEvent.click(screen.getByRole('button', { name: t.update }));
    await screen.findByText(t.unverified);
    first.unmount();
    renderAbout();
    await checkAgain();
    expect(screen.queryByText(t.unverified)).toBeNull();
    expect(screen.getByRole('button', { name: t.update })).toHaveProperty('disabled', false);
  });
});
