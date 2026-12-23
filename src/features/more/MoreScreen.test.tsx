import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { setSyncState, type SyncState } from '../../shared/sync';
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
      '#/more/coach',
      '#/more/about',
    ]);
    const first = screen.getAllByRole('list')[0]!;
    expect(
      within(first)
        .getAllByRole('link')
        .map(l => l.getAttribute('aria-labelledby')),
    ).toHaveLength(2);
    expect(screen.getByRole('link', { name: /^Profile/ })).toBeTruthy();
  });

  it('links GitHub sync to its own screen, and counts the files that need a choice', () => {
    setSyncState(sync({ 'athletes/me/log/2026-12-01.md': 'abc' }));
    render(<MoreScreen />);
    const row = screen.getByRole('link', { name: /^GitHub\ sync/ });
    expect(row.getAttribute('href')).toBe('#/more/sync');
    expect(row.textContent).toContain('1 file needs your choice');
  });

  it('shows the usual line on GitHub sync when nothing needs a choice', () => {
    setSyncState(sync({}));
    render(<MoreScreen />);
    expect(screen.getByRole('link', { name: /^GitHub\ sync/ }).textContent).toContain('Your data folder is a GitHub');
  });
});
