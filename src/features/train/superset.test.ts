import { describe, expect, it } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { groupRows, supersetTurn } from './superset';

const row = (id: string, superset?: string, done = 0): SessionRow => ({
  id,
  name: id,
  kit: '',
  side: '',
  previous: [],
  previousDate: '',
  goals: [
    { load: '10', reps: '10' },
    { load: '10', reps: '10' },
  ],
  did: done ? Array<string>(done).fill('10 × 10') : null,
  ...(superset && { superset }),
});
const isDone = (r: SessionRow) => (r.did?.length ?? 0) >= r.goals.length;

describe('groupRows', () => {
  it('draws neighbours of one superset together, keeping the order', () => {
    const groups = groupRows([row('a', 'A'), row('b', 'A'), row('c'), row('d')]);
    expect(groups.map(g => [g.superset, g.rows.map(r => r.id)])).toEqual([
      ['A', ['a', 'b']],
      [undefined, ['c']],
      [undefined, ['d']],
    ]);
  });
});

describe('supersetTurn', () => {
  const pair = [row('a', 'A'), row('b', 'A'), row('c')];

  it('goes to the partner at once and rests when the round is over', () => {
    expect(supersetTurn(pair, 'a', isDone)).toMatchObject({ row: { id: 'b' }, rest: false });
    expect(supersetTurn(pair, 'b', isDone)).toMatchObject({ row: { id: 'a' }, rest: true });
  });

  it('stays within the neighbours that are drawn together', () => {
    const apart = [row('a', 'A'), row('b', 'A'), row('c'), row('d', 'A'), row('e', 'A')];
    expect(supersetTurn(apart, 'b', isDone)).toMatchObject({ row: { id: 'a' }, rest: true });
  });

  it('is nothing for an exercise on its own, or once the others are finished', () => {
    expect(supersetTurn(pair, 'c', isDone)).toBeNull();
    expect(supersetTurn([row('a', 'A'), row('b', 'A', 2)], 'a', isDone)).toBeNull();
  });
});
