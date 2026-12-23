import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { AboutScreen } from './AboutScreen';

const updater = vi.hoisted(() => ({ check: vi.fn(), relaunch: vi.fn() }));
vi.mock('@tauri-apps/plugin-updater', () => ({ check: updater.check }));
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: updater.relaunch }));

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

beforeEach(() => {
  (window as unknown as { __TAURI_INTERNALS__: object }).__TAURI_INTERNALS__ = {};
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(MAC);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(releasesBody([{ tag: 'v99.0.0' }])), { status: 200 })),
  );
  updater.check.mockReset();
  updater.relaunch.mockReset().mockResolvedValue(undefined);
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

describe('Check for updates on the Mac app', () => {
  it('offers Install and restart instead of the release link, and restarts after installing', async () => {
    const downloadAndInstall = vi.fn().mockResolvedValue(undefined);
    updater.check.mockResolvedValue({ version: '99.0.0', downloadAndInstall });
    await findNewer();
    expect(screen.queryByRole('link', { name: 'Open release page' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    await vi.waitFor(() => expect(updater.relaunch).toHaveBeenCalledOnce());
    expect(downloadAndInstall).toHaveBeenCalledOnce();
  });

  it('says so, and links the release page, when the updater finds nothing', async () => {
    updater.check.mockResolvedValue(null);
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    expect(await screen.findByText(/not published yet/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open release page' })).toBeTruthy();
    expect(updater.relaunch).not.toHaveBeenCalled();
  });

  it('says the same when the manifest is missing and the plugin reports release not found', async () => {
    updater.check.mockRejectedValue(new Error('Could not fetch a valid release JSON from the remote'));
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    expect(await screen.findByText(/not published yet/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open release page' })).toBeTruthy();
  });

  it('says you are offline, keeps the link, and can try again', async () => {
    updater.check.mockRejectedValue(new Error('error sending request for url'));
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    expect(await screen.findByText(/Check your connection/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Install and restart' })).toBeTruthy();
  });

  it('says nothing was changed when the download fails, keeps the link, and can try again', async () => {
    updater.check.mockRejectedValue(new Error('signature verification failed'));
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    expect(await screen.findByText(/couldn't be installed, so nothing was changed/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open release page' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Install and restart' })).toBeTruthy();
    expect(updater.relaunch).not.toHaveBeenCalled();
  });

  it('tells you to reopen the app when it is installed but cannot restart', async () => {
    updater.check.mockResolvedValue({ version: '99.0.0', downloadAndInstall: vi.fn().mockResolvedValue(undefined) });
    updater.relaunch.mockRejectedValue(new Error('no'));
    await findNewer();
    fireEvent.click(screen.getByRole('button', { name: 'Install and restart' }));
    expect(await screen.findByText(/The update is installed\. Close TallyLift/)).toBeTruthy();
    expect(screen.queryByText(/nothing was changed/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Install and restart' })).toBeNull();
  });
});
