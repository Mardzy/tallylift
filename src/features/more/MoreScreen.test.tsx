import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../shared/settings';
import { setSyncState, type SyncState } from '../../shared/sync';
import { APP_VERSION } from '../../shared/version';
import { useUpdateStore } from '../../shared/updates';
import { MoreScreen } from './MoreScreen';

const sync = (conflicts: SyncState['conflicts']): SyncState => ({
  head: null,
  manifest: {},
  pending: {},
  conflicts,
  reasons: {},
  allowed: {},
  lastSync: null,
  lastError: null,
});

afterEach(() => {
  cleanup();
  setSyncState(null);
  setSettings({ leftHanded: false });
  useUpdateStore.setState({ available: null });
});

describe('MoreScreen', () => {
  it('is titled More, with no Back, and groups its rows under You, Training and App', () => {
    render(<MoreScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'More' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['You', 'Training', 'App']);
  });

  it('makes every row a link to its route', () => {
    render(<MoreScreen />);
    const links = screen.getAllByRole('link').map(l => [l.textContent, l.getAttribute('href')]);
    expect(links.map(([, href]) => href)).toEqual([
      '#/profile',
      '#/profile/quick-add',
      '#/splits',
      '#/exercises',
      '#/more/settings',
      '#/more/sync',
      '#/more/coach',
      '#/more/about',
    ]);
    expect(screen.getByRole('link', { name: /^Profile/ })).toBeTruthy();
  });

  it('links GitHub sync to its own screen, and counts the files that need a choice', () => {
    setSyncState(sync({ 'athletes/me/log/2026-12-01.md': 'abc' }));
    render(<MoreScreen />);
    const row = screen.getByRole('link', { name: /^GitHub sync/ });
    expect(row.getAttribute('href')).toBe('#/more/sync');
    expect(row.textContent).toContain('1 file needs your choice');
  });

  it('shows the GitHub sync row before any sync is connected, so it can be connected from here (#761)', () => {
    render(<MoreScreen />);
    expect(screen.getByRole('link', { name: /^GitHub sync/ }).getAttribute('href')).toBe('#/more/sync');
  });

  it('shows the usual line on GitHub sync when nothing needs a choice', () => {
    setSyncState(sync({}));
    render(<MoreScreen />);
    expect(screen.getByRole('link', { name: /^GitHub sync/ }).textContent).toContain(
      'Back up and share your log through GitHub',
    );
  });

  it('shows no update row until a newer release is known', () => {
    render(<MoreScreen />);
    expect(screen.queryByText('Update available')).toBeNull();
  });

  it('hides a saved release the installed app has already caught up with', () => {
    useUpdateStore.setState({
      available: { version: APP_VERSION, url: 'https://github.com/Mardzy/tallylift/releases/tag/v0.1.0' },
    });
    render(<MoreScreen />);
    expect(screen.queryByText('Update available')).toBeNull();
  });

  it('shows an Update available row that opens the release page', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const url = 'https://github.com/Mardzy/tallylift/releases/tag/v9.9.9';
    useUpdateStore.setState({ available: { version: '9.9.9', url } });
    render(<MoreScreen />);
    const row = screen.getByRole('button', { name: /^Update available/ });
    expect(row.textContent).toContain('Version 9.9.9 is out');
    fireEvent.click(row);
    expect(open).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer');
    open.mockRestore();
  });
});
