import { describe, expect, it } from 'vitest';
import { resolve } from '../../routes';
import {
  backFor,
  DESTINATIONS,
  layoutFor,
  leavesMore,
  showsCoachButton,
  sidebarDestinations,
  tabFor,
  currentTab,
} from './navModel';

const SIDEBAR = [
  '#/profile',
  '#/profile/quick-add',
  '#/splits',
  '#/exercises',
  '#/more/settings',
  '#/more/coach',
  '#/more/about',
];

/** The Back of a hash route, as the shell computes it. */
const backOf = (route: string, layout: Parameters<typeof backFor>[3]) => {
  const { entry, params } = resolve(route, () => true);
  return backFor(entry, params, route, layout, SIDEBAR);
};

describe('layoutFor', () => {
  it('is a bar under 600 px, a rail to 1023 px and a sidebar from 1024 px', () => {
    expect(layoutFor({ medium: false, large: false })).toBe('bar');
    expect(layoutFor({ medium: true, large: false })).toBe('rail');
    expect(layoutFor({ medium: true, large: true })).toBe('sidebar');
  });
});

describe('destinations', () => {
  it('are Train, Results and More, and the sidebar lists the first two', () => {
    expect(DESTINATIONS.map(d => d.href)).toEqual(['#/today', '#/history', '#/more']);
    expect(sidebarDestinations().map(d => d.tab)).toEqual(['today', 'history']);
  });
});

describe('leavesMore', () => {
  it('sends #/more away from 1024 px only', () => {
    expect(leavesMore('more', 'sidebar')).toBe(true);
    expect(leavesMore('more', 'rail')).toBe(false);
    expect(leavesMore('more', 'bar')).toBe(false);
    expect(leavesMore('more/about', 'sidebar')).toBe(false);
  });
});

describe('backFor', () => {
  it('has no Back on Train, Results and More', () => {
    for (const route of ['today', 'history', 'more']) {
      expect(backOf(route, 'bar'), route).toBeNull();
    }
  });

  it('goes up one level at a time on a phone: edit, session, Splits, More', () => {
    expect(backOf('splits/Pull%20A/edit', 'bar')).toBe('#/splits/Pull%20A');
    expect(backOf('splits/Pull%20A', 'bar')).toBe('#/splits');
    expect(backOf('splits', 'bar')).toBe('#/more');
  });

  it('stops at a sidebar item from 1024 px', () => {
    expect(backOf('splits/Pull%20A/edit', 'sidebar')).toBe('#/splits/Pull%20A');
    expect(backOf('splits/Pull%20A', 'sidebar')).toBe('#/splits');
    expect(backOf('splits', 'sidebar')).toBeNull();
    expect(backOf('more/settings', 'sidebar')).toBeNull();
    expect(backOf('more/about', 'sidebar')).toBeNull();
  });

  it('keeps Back on a sidebar item at a rail width', () => {
    expect(backOf('more/settings', 'rail')).toBe('#/more');
  });

  it('goes up from Settings to More, and from developer settings to Settings', () => {
    expect(backOf('more/settings', 'bar')).toBe('#/more');
    expect(backOf('more/settings/developer', 'sidebar')).toBe('#/more/settings');
  });
});

describe('showsCoachButton', () => {
  it('is on every screen but the AI coach settings screens', () => {
    for (const route of ['today', 'history', 'more', 'splits', 'exercises', 'profile', 'more/settings']) {
      expect(showsCoachButton(route)).toBe(true);
    }
    for (const route of ['more/coach', 'more/coach/about', 'more/coach/key']) {
      expect(showsCoachButton(route)).toBe(false);
    }
  });
});

describe('tabFor', () => {
  const detail = { path: 'exercises/:id', tab: 'more' } as const;
  it('keeps Train highlighted on an exercise opened from Train, and on its edit screen', () => {
    expect(tabFor(detail, 'today')).toBe('today');
    expect(tabFor({ path: 'exercises/:id/edit', tab: 'more' }, 'today')).toBe('today');
  });
  it('highlights More when the exercise is opened from the library or by a link', () => {
    expect(tabFor(detail, 'more')).toBe('more');
    expect(tabFor(detail, null)).toBe('more');
  });
  it('leaves other screens on their own tab', () => {
    expect(tabFor({ path: 'exercises', tab: 'more' }, 'today')).toBe('more');
  });
});

describe('currentTab', () => {
  const detail = { path: 'exercises/:id', tab: 'more' } as const;
  it('marks only the screen\'s own tab in the sidebar, even when opened from Train', () => {
    expect(currentTab(detail, 'today', 'sidebar')).toBe('more');
  });
  it('keeps the tab from tabFor on the bar and the rail', () => {
    expect(currentTab(detail, 'today', 'bar')).toBe('today');
    expect(currentTab(detail, 'today', 'rail')).toBe('today');
  });
});
