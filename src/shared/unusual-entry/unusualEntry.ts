// The "are you sure?" threshold for a typed set (#755). Nothing here rejects a value: weights and reps have no limit
// (Paul, 2026-12-20), so a set past these numbers is only asked about once and saved as typed when confirmed.
// The numbers are the ones the coach plugin's `validate` calls implausible.

/** Above this many kilograms a weight is asked about. */
export const UNUSUAL_KG = 1000;
/** Above this many reps a set is asked about. */
export const UNUSUAL_REPS = 100;

/** What looks like a typo: the weight, the reps, or both. */
export type UnusualEntry = 'load' | 'reps' | 'both';

/** The number in a stored load: "1500" -> 1500, "BW+2000" -> 2000. Nothing readable gives 0. */
const amount = (load: string): number => Number(/\d+(?:\.\d+)?/.exec(load)?.[0] ?? 0);

/** Which of the typed weight (in kg, as stored) and reps are past the thresholds, or null when neither is. */
export function unusualEntry(storedLoad: string, reps: string): UnusualEntry | null {
  const load = amount(storedLoad) > UNUSUAL_KG;
  const many = Number(reps.trim()) > UNUSUAL_REPS;
  return load && many ? 'both' : load ? 'load' : many ? 'reps' : null;
}
