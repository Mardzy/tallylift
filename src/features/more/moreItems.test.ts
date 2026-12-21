import { describe, expect, it } from 'vitest';
import { itemForRoute, MORE_ITEMS, visibleGroups } from './moreItems';

const off = { syncConnected: false, flagExample: false };

describe('visibleGroups', () => {
  it('lists You, Training and App, with GitHub sync and the flag example hidden', () => {
    const groups = visibleGroups(off);
    expect(groups.map(g => g.id)).toEqual(['you', 'training', 'app']);
    expect(groups.map(g => g.items.map(i => i.id))).toEqual([
      ['profile', 'quickAdd'],
      ['splits', 'exercises'],
      ['settings', 'aiCoach', 'about'],
    ]);
  });

  it('shows GitHub sync only while connected, and the flag example only while its flag is on', () => {
    const app = (on: typeof off) =>
      visibleGroups(on)
        .find(g => g.id === 'app')
        ?.items.map(i => i.id);
    expect(app({ ...off, syncConnected: true })).toEqual(['settings', 'githubSync', 'aiCoach', 'about']);
    expect(app({ ...off, flagExample: true })).toEqual(['settings', 'aiCoach', 'about', 'flagExample']);
  });
});

describe('itemForRoute', () => {
  it('finds the item whose link is the longest prefix of the route', () => {
    expect(itemForRoute('profile', MORE_ITEMS)).toBe('profile');
    expect(itemForRoute('profile/weight/new', MORE_ITEMS)).toBe('profile');
    expect(itemForRoute('profile/quick-add', MORE_ITEMS)).toBe('quickAdd');
    expect(itemForRoute('splits/Pull%20A/edit', MORE_ITEMS)).toBe('splits');
    expect(itemForRoute('exercises', MORE_ITEMS)).toBe('exercises');
    expect(itemForRoute('more/settings/developer', MORE_ITEMS)).toBe('settings');
    expect(itemForRoute('more/about', MORE_ITEMS)).toBe('about');
    expect(itemForRoute('more/coach/key', MORE_ITEMS)).toBe('aiCoach');
  });

  it('finds nothing on Train, Results and More', () => {
    expect(itemForRoute('today', MORE_ITEMS)).toBeNull();
    expect(itemForRoute('history/2026-12-08', MORE_ITEMS)).toBeNull();
    expect(itemForRoute('more', MORE_ITEMS)).toBeNull();
  });

  it('does not match a name that only starts the same way', () => {
    expect(itemForRoute('splitsx', MORE_ITEMS)).toBeNull();
  });
});
