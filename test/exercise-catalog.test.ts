import { describe, expect, it } from 'vitest';
import curated from '../exercises.json';
import catalog from '../exercises.catalog.json';
import { exerciseNames, withCatalog } from '../lib/exercise-catalog.ts';
import { legacyTarget } from '../lib/exercise-legacy.ts';
import type { ExerciseDisplay, ExerciseNames } from '../lib/types.ts';

const entry = (name: string): ExerciseDisplay => ({ name, kit: '', side: '' });

describe('withCatalog', () => {
  it('lets an entry with the same id replace the catalog one and keeps the rest', () => {
    const mine = { 'Cable Curl': entry('Mine') };
    const out = withCatalog(mine, { 'Cable Curl': entry('Theirs'), 'Ab Wheel': entry('Ab Wheel') });
    expect(out['Cable Curl']?.name).toBe('Mine');
    expect(Object.keys(out).sort()).toEqual(['Ab Wheel', 'Cable Curl']);
  });
});

describe('the bundled catalog', () => {
  const all = catalog as ExerciseNames;

  it('holds all 897 free-exercise-db exercises, and exercises.json adds to them', () => {
    expect(Object.keys(all)).toHaveLength(897);
    const own = Object.keys(curated).filter(k => !(k in all));
    expect(Object.keys(exerciseNames)).toHaveLength(897 + own.length);
  });

  it('gives every entry its name, muscles, level and category', () => {
    for (const [id, e] of Object.entries(all)) {
      expect(e.name).toBe(id);
      expect(e.primaryMuscles?.length ?? 0).toBeGreaterThan(0);
      expect(['beginner', 'intermediate', 'expert']).toContain(e.level);
      expect(e.category).toBeTruthy();
    }
  });
});

describe('names in the merged list', () => {
  it('name one exercise each, so the chat never has to ask which', () => {
    const seen = new Map<string, string[]>();
    for (const [id, e] of Object.entries(exerciseNames)) {
      if (e.archived && legacyTarget(id, exerciseNames)) continue;
      for (const n of new Set([id, e.name, ...(e.aliases ?? [])]))
        seen.set(n.toLowerCase(), [...(seen.get(n.toLowerCase()) ?? []), id]);
    }
    const clashes = [...seen].filter(([, ids]) => new Set(ids).size > 1);
    // The two Bayesian curl entries share one display name by design; they are told apart by their ids.
    expect(clashes.map(([n]) => n)).toEqual(['bayesian curl']);
  });

  it('keep an old name as an alias of its catalog exercise', () => {
    expect(exerciseNames['Barbell Squat']?.aliases).toContain('Back Squat');
  });
});
