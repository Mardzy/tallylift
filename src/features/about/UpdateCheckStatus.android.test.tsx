import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { AboutScreen } from './AboutScreen';

const core = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({
  invoke: core.invoke,
  isTauri: () => true,
  Channel: class {
    onmessage: (m: unknown) => void = () => undefined;
  },
}));

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8)';

beforeEach(() => {
  (window as unknown as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__ = {};
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ANDROID);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])), { status: 200 })),
  );
  core.invoke.mockReset();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (window as unknown as { __TAURI_INTERNALS__?: object }).__TAURI_INTERNALS__;
});

async function findNewer() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AboutScreen back={null} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
  await screen.findByText('Version 99.0.0 is available');
}

describe('Update now on Android', () => {
  it('downloads and installs the release APK', async () => {
    core.invoke.mockImplementation(async (cmd: string) =>
      cmd.endsWith('can_install_unknown_apps') ? { allowed: true } : undefined,
    );
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }));
    await vi.waitFor(() => expect(core.invoke).toHaveBeenCalledWith('plugin:update-install|install_update'));
    expect(core.invoke).toHaveBeenCalledWith(
      'plugin:update-install|download_update',
      expect.objectContaining({ version: '99.0.0', url: expect.stringContaining('/v99.0.0/TallyLift-99.0.0.apk') }),
    );
  });

  it('offers Open settings when Install unknown apps is off, and opens it', async () => {
    core.invoke.mockImplementation(async (cmd: string) =>
      cmd.endsWith('can_install_unknown_apps') ? { allowed: false } : undefined,
    );
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open settings' }));
    expect(core.invoke).toHaveBeenCalledWith('plugin:update-install|open_install_settings');
    expect(core.invoke).not.toHaveBeenCalledWith('plugin:update-install|download_update', expect.anything());
  });

  it('says what went wrong and keeps the release-page fallback', async () => {
    core.invoke.mockImplementation(async (cmd: string) => {
      if (cmd.endsWith('can_install_unknown_apps')) return { allowed: true };
      if (cmd.endsWith('download_update')) throw 'ERR_HASH_MISMATCH';
      return undefined;
    });
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Update now' }));
    expect(await screen.findByText(/didn't pass TallyLift's checks/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Open release page' }).length).toBeGreaterThan(0);
  });
});
