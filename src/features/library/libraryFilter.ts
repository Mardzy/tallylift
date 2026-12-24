// Search and filter the exercise library: pure functions, no React.
import { isHiddenOld } from '../../../lib/exercise-legacy';
import type { ExerciseDisplay, ExerciseNames } from '../../../lib/types';

export type Facet = 'equipment' | 'muscle' | 'type';
export const FACETS: readonly Facet[] = ['equipment', 'muscle', 'type'];

export type Picked = Record<Facet, string[]>;
export const emptyPicked = (): Picked => ({ equipment: [], muscle: [], type: [] });

export interface Entry {
  id: string;
  e: ExerciseDisplay;
}

const valuesOf: Record<Facet, (e: ExerciseDisplay) => string[]> = {
  equipment: e => (e.equipment ? [e.equipment] : []),
  muscle: e => e.primaryMuscles ?? [],
  type: e => (e.mechanic ? [e.mechanic] : []),
};

/** Every exercise by name, except the old names kept only so saved splits still open. */
export const entriesOf = (names: ExerciseNames): Entry[] =>
  Object.entries(names)
    .filter(([id, e]) => !isHiddenOld(id, e, names))
    .map(([id, e]) => ({ id, e }))
    .sort((a, b) => a.e.name.localeCompare(b.e.name));

/** `q` is lower-cased and trimmed. Matches the id, name, equipment line, equipment, aliases and muscles. */
export const matchesText = ({ id, e }: Entry, q: string): boolean =>
  [id, e.name, e.kit, e.equipment, ...(e.aliases ?? []), ...(e.primaryMuscles ?? [])].some(t =>
    t?.toLowerCase().includes(q),
  );

/** Within a facet any picked value matches; across facets all must. `skip` leaves one facet out, to count its options. */
export function passes(entry: Entry, query: string, picked: Picked, skip?: Facet): boolean {
  const q = query.trim().toLowerCase();
  if (q && !matchesText(entry, q)) return false;
  return FACETS.every(
    f => f === skip || picked[f].length === 0 || valuesOf[f](entry.e).some(v => picked[f].includes(v)),
  );
}

/** The options of one facet with how many exercises each would show, given the other facets. Picked values stay listed. */
export function optionsOf(entries: Entry[], facet: Facet, query: string, picked: Picked): [string, number][] {
  const counts = new Map<string, number>();
  for (const x of entries) {
    if (!passes(x, query, picked, facet)) continue;
    for (const v of valuesOf[facet](x.e)) counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  for (const v of picked[facet]) if (!counts.has(v)) counts.set(v, 0);
  return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
}

export const toggleValue = (picked: Picked, facet: Facet, value: string): Picked => ({
  ...picked,
  [facet]: picked[facet].includes(value) ? picked[facet].filter(v => v !== value) : [...picked[facet], value],
});

/** One tag per picked value, in facet order. */
export const activeOf = (picked: Picked): { facet: Facet; value: string }[] =>
  FACETS.flatMap(facet => picked[facet].map(value => ({ facet, value })));

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
