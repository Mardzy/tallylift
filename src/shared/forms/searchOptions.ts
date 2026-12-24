import type { DropdownOption } from './DropdownField';

/** A list longer than this is searched instead of picked from. */
export const SEARCH_FROM = 20;
/** The most options a search lists; the rest show up as the query narrows. */
export const SEARCH_LIMIT = 50;

/** The options whose label contains every word of `query` (any case), in order, at most `limit`; `more` says some were left out. */
export function searchOptions<T extends DropdownOption>(
  options: readonly T[],
  query: string,
  limit = SEARCH_LIMIT,
): { shown: T[]; more: boolean } {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = options.filter(o => words.every(w => o.label.toLowerCase().includes(w)));
  return { shown: matching.slice(0, limit), more: matching.length > limit };
}
