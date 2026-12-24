// The exercise list the app starts from: the generated free-exercise-db catalog, with the hand-written
// exercises.json (variations and gym-specific names) on top.
import curated from '../exercises.json';
import catalog from '../exercises.catalog.json';
import { isHiddenOld, LEGACY_NAMES, legacyTarget } from './exercise-legacy';
import type { ExerciseDisplay, ExerciseNames } from './types';

/** The catalog, then `names` on top: an entry with the same id replaces the catalog's. */
export const withCatalog = (names: ExerciseNames, entries: Record<string, ExerciseDisplay>): ExerciseNames => ({
  ...entries,
  ...names,
});

/** exercises.json entries that are an old name for a catalog exercise stay, hidden: logs under them resolve to the catalog id. */
const hideOld = (names: ExerciseNames, all: ExerciseNames): ExerciseNames =>
  Object.fromEntries(
    Object.entries(names).map(([id, e]) => [
      id,
      legacyTarget(id, all) && !(id in catalog) ? { ...e, archived: true } : e,
    ]),
  );

const lower = (n: string) => n.trim().toLowerCase();
const titled = (n: string) => n.replace(/(^|[\s(-])([a-z])/g, (_, pre: string, c: string) => pre + c.toUpperCase());

/**
 * The names `names` can be told apart by: an old name becomes an alias of the catalog exercise it stands for, and an
 * alias that another exercise's name, alias or old name also carries is dropped, so a name typed in the chat or the
 * search names one exercise. Exact ids and display names always stay.
 */
export function settleNames(names: ExerciseNames): ExerciseNames {
  const live = Object.entries(names).filter(([id, e]) => !isHiddenOld(id, e, names));
  const claims = new Map<string, number>();
  const claim = (n: string) => claims.set(lower(n), (claims.get(lower(n)) ?? 0) + 1);
  const titles = new Set(live.flatMap(([id, e]) => [lower(id), lower(e.name)]));
  const old = new Map<string, string[]>();
  for (const [from, to] of Object.entries(LEGACY_NAMES)) {
    if (!(to in names)) continue;
    old.set(to, [...(old.get(to) ?? []), titled(from)]);
    claim(from);
  }
  for (const [id, e] of live) for (const n of new Set([id, e.name])) claim(n);
  for (const [, e] of live) for (const a of new Set(e.aliases ?? [])) claim(a);
  const out: ExerciseNames = { ...names };
  for (const [id, e] of live) {
    const own = new Set([lower(id), lower(e.name)]);
    const kept = (e.aliases ?? []).filter(a => !own.has(lower(a)) && claims.get(lower(a)) === 1);
    // An old name wins over a hand-written alias, but never over another exercise's own name.
    const added = (old.get(id) ?? []).filter(a => !own.has(lower(a)) && !titles.has(lower(a)));
    const aliases = [...new Set([...kept, ...added])];
    out[id] = { ...e, ...(aliases.length ? { aliases } : {}) };
    if (!aliases.length) delete out[id].aliases;
  }
  return out;
}

/** The catalog plus exercises.json: what the store, the builder and the AI coach start from. */
export const exerciseNames: ExerciseNames = (() => {
  const merged = withCatalog(curated as ExerciseNames, catalog as ExerciseNames);
  return settleNames(withCatalog(hideOld(curated as ExerciseNames, merged), catalog as ExerciseNames));
})();
