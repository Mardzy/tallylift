import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { MoreScreen } from './MoreScreen';

afterEach(() => {
  cleanup();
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
    expect(screen.getByRole('link', { name: 'Profile' })).toBeTruthy();
  });
});
