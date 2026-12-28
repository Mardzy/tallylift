// Supersets (#971): exercises done back to back, marked with a `superset A` tag at the start of a plan line's note or
// of a program row's Notes cell. The same letter means the same group. The coach plugin reads it as an ordinary note.
// Pure functions. See lib/store/CONTRACT.md.

/** The tag: alone, or followed by ";" and the rest of the note. "superset a bit heavy" is not one. */
const TAG = /^\s*superset\s+([a-z])\s*(?:;\s*|$)/i;

/** The group letter of a note, upper case; null when it has no tag. */
export const supersetOf = (note: string | undefined): string | null => note?.match(TAG)?.[1]?.toUpperCase() ?? null;

/** The note with its tag set to `letter`, or taken off (null). The rest of the note is kept. */
export function withSuperset(note: string, letter: string | null): string {
  const rest = note.replace(TAG, '').trim();
  if (!letter) return rest;
  return rest ? `superset ${letter}; ${rest}` : `superset ${letter}`;
}

/** The group letter of each exercise in order; null for none. */
export type Groups = readonly (string | null)[];

const unused = (groups: Groups): string =>
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(letter => !groups.includes(letter)) ?? 'Z';

/** Whether the exercise at `at` is in one group with the one after it. */
export const linkedToNext = (groups: Groups, at: number): boolean => !!groups[at] && groups[at] === groups[at + 1];

/** A letter only one of `indexes` still has is no group: it is taken off. */
function dropSingle(groups: (string | null)[], indexes: number[]): void {
  if (indexes.length === 1) groups[indexes[0]!] = null;
}

const holding = (groups: Groups, letter: string): number[] => groups.flatMap((g, i) => (g === letter ? [i] : []));

/** "Superset with next": `at` and the one after it share a group; a group the next one was in joins it whole. */
export function linkNext(groups: Groups, at: number): (string | null)[] {
  const out = [...groups];
  if (at < 0 || at + 1 >= out.length) return out;
  const theirs = out[at + 1];
  const letter = out[at] ?? theirs ?? unused(out);
  if (theirs) for (const i of holding(out, theirs)) out[i] = letter;
  out[at] = letter;
  out[at + 1] = letter;
  return out;
}

/** "Remove from superset": `at` leaves its group; a group of one that is left is no group. */
export function unlink(groups: Groups, at: number): (string | null)[] {
  const out = [...groups];
  const letter = out[at];
  if (!letter) return out;
  out[at] = null;
  dropSingle(out, holding(out, letter));
  return out;
}

/** "Superset with next" turned off: the group is split between `at` and the one after it. */
export function breakAfter(groups: Groups, at: number): (string | null)[] {
  const out = [...groups];
  if (!linkedToNext(out, at)) return out;
  const letter = out[at]!;
  const after = holding(out, letter).filter(i => i > at);
  const fresh = unused(out);
  for (const i of after) out[i] = fresh;
  dropSingle(out, after);
  dropSingle(out, holding(out, letter));
  return out;
}
