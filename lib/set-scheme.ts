// A program's "Sets x Reps" cell as one rep target per set (#965). The app writes "3 x 8-12"; the coach plugin writes
// prose, such as "3 sets: top x 6–10; back-off (20–25% lighter) x 6–10; set 3 x AMRAP (30 s rest)" or
// "2 sets x 12–20, same weight every set". Pure functions.

const DEFAULT_SETS = 3;
const DEFAULT_REPS = '8-12';
const MAX_SETS = 10;

const REPS = String.raw`(\d+(?:\s*[–-]\s*\d+)?\+?|amrap|max)`;
/** "3 x 8-12", wherever it is in the cell ("Warm-up, then 3 x 8", "**3 x 5**"): every set the same. */
const UNIFORM = new RegExp(String.raw`(\d+)\s*[x×]\s*${REPS}`, 'i');
/** "3 sets: ..." with each set, or group of sets, after a ";". */
const COUNTED = /^\s*(\d+)\s*sets?\b\s*:?(.*)$/i;
const PART = new RegExp(String.raw`[x×]\s*${REPS}`, 'i');

const written = (reps: string): string => reps.replace(/\s+/g, '').replace('–', '-');
const count = (n: string): number => Math.min(Math.max(Number(n), 1), MAX_SETS);
const repeat = (n: number, reps: string): string[] => Array.from({ length: n }, () => reps);

/** The rep target of each set. A cell that says neither sets nor reps gets 3 x 8-12. */
export function setReps(cell: string): string[] {
  const counted = cell.match(COUNTED);
  if (!counted) {
    const uniform = cell.match(UNIFORM);
    return uniform ? repeat(count(uniform[1]!), written(uniform[2]!)) : repeat(DEFAULT_SETS, DEFAULT_REPS);
  }
  const named = (counted[2] ?? '').split(';').flatMap(part => {
    const reps = part.match(PART)?.[1];
    return reps ? [written(reps)] : [];
  });
  // Sets the cell does not name repeat the last one it does.
  return repeat(count(counted[1]!), DEFAULT_REPS).map((none, i) => named[i] ?? named.at(-1) ?? none);
}
