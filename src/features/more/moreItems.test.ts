import { describe, expect, it } from 'vitest';
import { itemsForRoute, MORE_ITEMS, visibleGroups } from './moreItems';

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

describe('itemsForRoute', () => {
  it('marks GitHub sync on its own screen, and Settings on Settings', () => {
    expect(itemsForRoute('more/sync', MORE_ITEMS)).toEqual(['githubSync']);
    expect(itemsForRoute('more/settings', MORE_ITEMS)).toEqual(['settings']);
  });

  it('finds the item whose link is the longest prefix of the route', () => {
    expect(itemsForRoute('profile', MORE_ITEMS)).toEqual(['profile']);
    expect(itemsForRoute('profile/weight/new', MORE_ITEMS)).toEqual(['profile']);
    expect(itemsForRoute('profile/quick-add', MORE_ITEMS)).toEqual(['quickAdd']);
    expect(itemsForRoute('splits/Pull%20A/edit', MORE_ITEMS)).toEqual(['splits']);
    expect(itemsForRoute('exercises', MORE_ITEMS)).toEqual(['exercises']);
    expect(itemsForRoute('more/settings/developer', MORE_ITEMS)).toEqual(['settings']);
    expect(itemsForRoute('more/about', MORE_ITEMS)).toEqual(['about']);
    expect(itemsForRoute('more/coach/key', MORE_ITEMS)).toEqual(['aiCoach']);
  });

  it('finds nothing on Train, Results and More', () => {
    expect(itemsForRoute('today', MORE_ITEMS)).toEqual([]);
    expect(itemsForRoute('history/2026-12-08', MORE_ITEMS)).toEqual([]);
    expect(itemsForRoute('more', MORE_ITEMS)).toEqual([]);
  });

  it('does not match a name that only starts the same way', () => {
    expect(itemsForRoute('splitsx', MORE_ITEMS)).toEqual([]);
  });
});
