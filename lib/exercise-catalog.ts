// The exercise list the app starts from: the generated free-exercise-db catalog, with the hand-written
// exercises.json (variations and gym-specific names) on top.
import curated from '../exercises.json';
import catalog from '../exercises.catalog.json';
import type { ExerciseDisplay, ExerciseNames } from './types';

/** The catalog, then `names` on top: an entry with the same id replaces the catalog's. */
export const withCatalog = (names: ExerciseNames, entries: Record<string, ExerciseDisplay>): ExerciseNames => ({
  ...entries,
  ...names,
});

/** The catalog plus exercises.json: what the store, the builder and the AI coach start from. */
export const exerciseNames: ExerciseNames = withCatalog(curated as ExerciseNames, catalog as ExerciseNames);
