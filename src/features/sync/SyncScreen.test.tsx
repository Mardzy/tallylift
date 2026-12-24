import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SyncStateProvider } from './SyncContext';
import { SyncScreen } from './SyncScreen';
import { conflictRows, copyRows, syncStatus } from './syncStatus';
import { syncState } from './syncTestKit';
import type { SyncScreenState } from './useSyncState';
import { stubNoAnimation } from '../../ui/noAnimation';

stubNoAnimation();
afterEach(cleanup);

function screenState(patch: Partial<SyncScreenState> = {}): SyncScreenState {
  const state = syncState({ lastSync: '2026-12-01T10:30:00.000Z' });
  return {
    connected: true,
    back: '#/more',
    repo: 'me/training · main',
    status: syncStatus(state, false),
    conflicts: [],
    copies: [],
    publicRepo: false,
    busy: false,
    failure: null,
    confirming: false,
    pending: 0,
    mirrored: false,
    syncNow: vi.fn(),
    keep: vi.fn(),
    putBack: vi.fn(),
    deleteCopy: vi.fn(),
    askDisconnect: vi.fn(),
    cancelDisconnect: vi.fn(),
    confirmDisconnect: vi.fn(),
    ...patch,
  };
}

const show = (patch: Partial<SyncScreenState> = {}) => {
  const state = screenState(patch);
  render(
    <SyncStateProvider value={state}>
      <SyncScreen />
    </SyncStateProvider>,
  );
  return state;
};

describe('SyncScreen', () => {
  it('is titled GitHub sync, with Back to More, the repository and the status', () => {
    show();
    expect(screen.getByRole('heading', { level: 1, name: 'GitHub sync' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    const status = screen.getByRole('status', { name: 'Sync status' });
    expect(status.textContent).toContain('me/training · main');
    expect(status.textContent).toContain('Everything is synced.');
  });

  it('has no Back from 1024 px, where sync is a sidebar item', () => {
    show({ back: null });
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('shows nothing while sync is not connected', () => {
    show({ connected: false });
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('shows the waiting, and the failure of the last sync', () => {
    const state = syncState({ pending: { 'a.md': null }, lastError: 'GitHub could not be reached.' });
    show({ status: syncStatus(state, false) });
    const status = screen.getByRole('status', { name: 'Sync status' });
    expect(status.textContent).toContain('1 change waiting to sync.');
    expect(status.textContent).toContain('GitHub could not be reached.');
  });

  it('syncs now, and is disabled and says Syncing… while it runs', () => {
    const state = show();
    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }));
    expect(state.syncNow).toHaveBeenCalledOnce();
    cleanup();
    show({ busy: true });
    expect(screen.getByRole('button', { name: 'Syncing…' }).hasAttribute('disabled')).toBe(true);
  });

  it("settles a file with Keep mine or Keep GitHub's", () => {
    const rows = conflictRows(syncState({ conflicts: { 'athletes/me/log/2026-12-01.md': 'abc' } }));
    const state = show({ conflicts: rows });
    expect(screen.getByText("log/2026-12-01.md wasn't synced")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep mine, log/2026-12-01.md' }));
    fireEvent.click(screen.getByRole('button', { name: "Keep GitHub's, log/2026-12-01.md" }));
    expect(state.keep).toHaveBeenNthCalledWith(1, 'athletes/me/log/2026-12-01.md', 'mine');
    expect(state.keep).toHaveBeenNthCalledWith(2, 'athletes/me/log/2026-12-01.md', 'theirs');
  });

  it('puts a set-aside copy back or deletes it', () => {
    const rows = copyRows([{ file: 'f1', path: 'exercises.md', at: '2026-12-02T09:00:00.000Z' }]);
    const state = show({ copies: rows });
    const section = screen.getByRole('region', { name: 'Set-aside copies' });
    expect(within(section).getByText(/^exercises\.md, set aside/)).toBeTruthy();
    fireEvent.click(within(section).getByRole('button', { name: 'Put back, exercises.md' }));
    fireEvent.click(within(section).getByRole('button', { name: 'Delete, exercises.md' }));
    expect(state.putBack).toHaveBeenCalledWith('f1');
    expect(state.deleteCopy).toHaveBeenCalledWith('f1');
  });

  it('asks before disconnecting, and says what stays on the device', () => {
    const state = show({ confirming: true, pending: 2 });
    const dialog = screen.getByRole('dialog', { name: 'Disconnect GitHub?' });
    expect(dialog.textContent).toContain("2 changes haven't synced yet.");
    fireEvent.click(within(dialog).getByRole('button', { name: 'Disconnect' }));
    expect(state.confirmDisconnect).toHaveBeenCalledOnce();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(state.cancelDisconnect).toHaveBeenCalledOnce();
  });

  it('warns above the status when the repository is public, and not otherwise', () => {
    show({ publicRepo: true });
    const warning = screen.getByRole('alert');
    expect(warning.textContent).toContain('This repository is public');
    expect(warning.textContent).toContain('Anyone can read your workouts, bodyweight and measurements');
    cleanup();
    show();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens the question from Disconnect, and shows a failed choice', () => {
    const state = show({ failure: 'That did not work. Try again.' });
    expect(screen.getByRole('alert').textContent).toContain('That did not work. Try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(state.askDisconnect).toHaveBeenCalledOnce();
  });

  it('says the token is removed and nothing on GitHub changes when nothing waits', () => {
    show({ confirming: true, pending: 0 });
    expect(screen.getByRole('dialog').textContent).toContain('Your data on GitHub is not changed.');
  });
});
