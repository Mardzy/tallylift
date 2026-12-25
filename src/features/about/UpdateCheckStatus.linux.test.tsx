import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { AboutScreen } from './AboutScreen';

const tauri = vi.hoisted(() => ({ invoke: vi.fn(), check: vi.fn(), relaunch: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: tauri.invoke, Channel: class {} }));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: tauri.check }));
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: tauri.relaunch }));

beforeEach(() => {
  (window as unknown as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__ = {};
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])), { status: 200 })),
  );
  tauri.check.mockReset().mockResolvedValue({ version: '99.0.0', downloadAndInstall: vi.fn() });
  tauri.relaunch.mockReset().mockResolvedValue(undefined);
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

describe('Check for updates on Linux', () => {
  it('offers Install and restart in an AppImage', async () => {
    tauri.invoke.mockResolvedValue(true);
    await findNewer();
    expect(await screen.findByRole('button', { name: 'Install and restart' })).toBeTruthy();
    expect(tauri.invoke).toHaveBeenCalledWith('can_self_update');
  });

  it('links the release page, with no install button, in a .deb or .rpm', async () => {
    tauri.invoke.mockResolvedValue(false);
    await findNewer();
    expect(await screen.findByRole('link', { name: 'Open release page' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Install and restart' })).toBeNull();
  });
});
