// The route table: one shape, a `parent` on every screen below a destination, none on the destinations themselves.
import { describe, expect, it } from 'vitest';
import { match, resolve, ROUTES, type Route } from './routes';

/** A link that matches a row: its :params filled with sample values, a * given one more segment. */
const linkFor = (path: string): string =>
  path
    .split('/')
    .map(part => (part === '*' ? 'rest' : part.startsWith(':') ? `${part.slice(1)}%201` : part))
    .join('/');

const parentOf = (route: string): string | null => {
  const { entry, params } = resolve(route, () => true);
  return entry.parent ? entry.parent(params) : null;
};

describe('route table', () => {
  it('has no parent on Train, Results and More', () => {
    for (const path of ['today', 'history', 'more']) {
      const row = ROUTES.find(r => r.path === path);
      expect(row, path).toBeDefined();
      expect(row?.parent, path).toBeUndefined();
    }
  });

  it('has a parent on every other row', () => {
    const without = ROUTES.filter(r => !r.parent).map(r => r.path);
    expect(without).toEqual(['today', 'history', 'more']);
  });

  it('opens each row by its own link', () => {
    for (const row of ROUTES) expect(resolve(linkFor(row.path), () => true).entry, row.path).toBe(row);
  });

  it('sends Back to a link that opens a screen, not home', () => {
    for (const row of ROUTES) {
      const link = linkFor(row.path);
      const parent = parentOf(link);
      if (parent === null) continue;
      expect(parent.startsWith('#/'), `${row.path} -> ${parent}`).toBe(true);
      const up = resolve(parent.slice(2), () => true);
      expect(up.redirected, `${row.path} -> ${parent}`).toBe(false);
    }
  });

  it('goes up one level at a time and ends at a destination', () => {
    const chain = (start: string): string[] => {
      const out = [`#/${start}`];
      for (let at = parentOf(start); at !== null && out.length < 8; at = parentOf(at.slice(2))) out.push(at);
      return out;
    };
    expect(chain('splits/Pull%20A/edit')).toEqual([
      '#/splits/Pull%20A/edit',
      '#/splits/Pull%20A',
      '#/splits',
      '#/more',
    ]);
    expect(chain('exercises/Leg%20Press/edit')).toEqual([
      '#/exercises/Leg%20Press/edit',
      '#/exercises/Leg%20Press',
      '#/exercises',
      '#/more',
    ]);
    expect(chain('history/review/2026-W50')).toEqual(['#/history/review/2026-W50', '#/history']);
    expect(chain('history/2026-12-10')).toEqual(['#/history/2026-12-10', '#/history']);
    expect(chain('profile/weight/new')).toEqual(['#/profile/weight/new', '#/profile', '#/more']);
    expect(chain('profile/settings/developer')).toEqual([
      '#/profile/settings/developer',
      '#/profile/settings',
      '#/more',
    ]);
    expect(chain('oneoff')).toEqual(['#/oneoff', '#/today']);
    for (const row of ROUTES) {
      const steps = chain(linkFor(row.path));
      expect(steps.length, row.path).toBeLessThan(8);
      expect(['today', 'history', 'more'], row.path).toContain(steps.at(-1)!.slice(2).split('/')[0]);
    }
  });

  it('encodes a name with spaces in the parent link', () => {
    const row = ROUTES.find(r => r.path === 'splits/:session/slot/:slot') as Route;
    expect(row.parent?.({ session: 'Pull A', slot: '2' })).toBe('#/splits/Pull%20A');
  });

  it('keeps matching the way it did', () => {
    expect(match('splits/:session', 'splits/Pull%20A')).toEqual({ session: 'Pull A' });
    expect(resolve('nowhere').route).toBe('today');
    expect(resolve('sessions/x').route).toBe('today');
  });
});
