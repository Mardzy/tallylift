import { describe, expect, it } from 'vitest';
import type { ExerciseNames } from '../../../lib/types';
import { activeOf, entriesOf, emptyPicked, optionsOf, passes, toggleValue } from './libraryFilter';

const names: ExerciseNames = {
  'Chest Fly': {
    name: 'Chest Fly',
    kit: 'Pec deck',
    side: '',
    aliases: ['pec deck'],
    equipment: 'machine',
    primaryMuscles: ['chest'],
    mechanic: 'isolation',
  },
  'Lat Pulldown': {
    name: 'Lat Pulldown',
    kit: '',
    side: '',
    equipment: 'cable',
    primaryMuscles: ['lats'],
    mechanic: 'compound',
  },
  'Bench Press': {
    name: 'Bench Press',
    kit: '',
    side: '',
    equipment: 'barbell',
    primaryMuscles: ['chest'],
    mechanic: 'compound',
  },
};
const entries = entriesOf(names);

describe('libraryFilter', () => {
  it('sorts by name', () => {
    expect(entries.map(x => x.id)).toEqual(['Bench Press', 'Chest Fly', 'Lat Pulldown']);
  });

  it('searches names, aliases, equipment and muscles', () => {
    const hits = (q: string) => entries.filter(x => passes(x, q, emptyPicked())).map(x => x.id);
    expect(hits('pulldown')).toEqual(['Lat Pulldown']);
    expect(hits('PEC DECK')).toEqual(['Chest Fly']);
    expect(hits('chest')).toEqual(['Bench Press', 'Chest Fly']);
    expect(hits('barbell')).toEqual(['Bench Press']);
    expect(hits('  ')).toHaveLength(3);
  });

  it('combines facets with AND and values within a facet with OR', () => {
    let picked = toggleValue(emptyPicked(), 'muscle', 'chest');
    picked = toggleValue(picked, 'muscle', 'lats');
    expect(entries.filter(x => passes(x, '', picked))).toHaveLength(3);
    picked = toggleValue(picked, 'type', 'compound');
    expect(entries.filter(x => passes(x, '', picked)).map(x => x.id)).toEqual(['Bench Press', 'Lat Pulldown']);
  });

  it('toggles a value off again and lists active values in facet order', () => {
    const on = toggleValue(toggleValue(emptyPicked(), 'type', 'compound'), 'equipment', 'cable');
    expect(activeOf(on)).toEqual([
      { facet: 'equipment', value: 'cable' },
      { facet: 'type', value: 'compound' },
    ]);
    expect(toggleValue(on, 'type', 'compound').type).toEqual([]);
  });

  it('counts options against the other facets and keeps picked values listed', () => {
    const picked = toggleValue(emptyPicked(), 'type', 'compound');
    expect(optionsOf(entries, 'muscle', '', picked)).toEqual([
      ['chest', 1],
      ['lats', 1],
    ]);
    const empty = toggleValue(emptyPicked(), 'equipment', 'bands');
    expect(optionsOf(entries, 'equipment', '', empty).find(([v]) => v === 'bands')).toEqual(['bands', 0]);
  });
});
