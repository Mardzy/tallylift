// "Your numbers only" (#120): an apply tool runs straight away only when every number in its input is one the person
// typed this turn. Anything else (a number the model inferred, rounded or made up) goes to a confirm card instead.
// There are no range or plausibility limits on purpose (Paul, 2026-12-20): a typed 300 kg is the person's call.

/** A run of digits with `.` or `,` between groups: "80", "62.5", "62,5", "8,8,7". */
const NUMBER_TOKEN = /\d+(?:[.,]\d+)*/g;
/**
 * A number grouped in thousands, where nobody can tell a separator from a decimal mark: "1,000", "1,000,000",
 * "1,000.5", "1.000", "1.000.000", "1.000,5", and a space-grouped one that ends in 000 ("1 000", "12 000").
 * The first group has no leading zero, so "0.500" stays a decimal.
 */
const THOUSANDS =
  /(?<![\d.,])[1-9]\d{0,2}(?:(?:,\d{3})+(?:\.\d+)?|(?:\.\d{3})+(?:,\d+)?|(?: \d{3})*(?: 000))(?![\d]|[.,]\d)/g;
/** Equal for numbers a person writes (at most a few decimals), without float noise. */
const sameNumber = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/**
 * Every number in what the person typed, each read one way only, so a write must carry exactly what was typed.
 * A dot is a decimal point. One comma between two digit groups is a decimal comma: "62,5" is 62.5, never 62 or 5,
 * so a set logged as 62 kg or 5 reps from "62,5" waits for a confirm card. Two or more commas make a list of reps:
 * "8,8,7" is 8, 8 and 7 (so is "8, 8" with a space; "8,8" alone reads as 8.8 and asks first). A comma before
 * exactly three digits ("1,000"), a number grouped in thousands ("1,000,000", "1.000", "1 000": see THOUSANDS) is
 * a separator or a decimal mark, and nobody can tell which: it gives no number, so any write using it asks first
 * (Paul, 2026-12-21: always clear ambiguity with a question).
 * Anything between numbers separates them, so "80x8", "80×8", "80 for 8" and "80kg 8" all give 80 and 8.
 */
export function typedNumbers(text: string): number[] {
  return [...text.replace(THOUSANDS, ' ').matchAll(NUMBER_TOKEN)].flatMap(([token]) => {
    const parts = token.split(',');
    if (parts.length === 2 && !token.includes('.') && /^\d{3}$/.test(parts[1] ?? '')) return [];
    const values = parts.length === 2 && !token.includes('.') ? [parts.join('.')] : parts;
    return values.map(Number).filter(Number.isFinite);
  });
}

/** Every number anywhere in a tool's input (objects and arrays, at any depth), in order. */
export function numbersIn(input: unknown): number[] {
  if (typeof input === 'number') return [input];
  if (Array.isArray(input)) return input.flatMap(numbersIn);
  if (typeof input === 'object' && input !== null) return Object.values(input).flatMap(numbersIn);
  return [];
}

/** The numbers in `values` the person didn't type in `text` (a sign doesn't count: "-2 cm" types 2). */
export function untypedNumbers(values: number[], text: string): number[] {
  const typed = typedNumbers(text);
  return values.filter(value => !typed.some(t => sameNumber(t, Math.abs(value))));
}

/** What a phrase says about which typed numbers are loads and which are reps. */
export interface TypedRoles {
  loads: number[];
  reps: number[];
  /** Numbers of an "A @ B" with no unit: 8 reps at 60 kg or 8 kg for 60 reps, so a write using either asks first. */
  ambiguous: number[];
}
/** One number as typed: a comma before one digit not followed by more is a decimal comma ("62,5"). */
const NUM = String.raw`\d+(?:\.\d+|,\d+(?![\d,]))?`;
const toNumber = (text: string) => Number(text.replace(',', '.'));
const LOAD_UNIT = new RegExp(String.raw`(${NUM})\s*(?:kg|lbs?)\b`, 'gi');
const REPS_WORD = new RegExp(String.raw`(${NUM})\s*reps?\b`, 'gi');
const PAIR = new RegExp(
  String.raw`(${NUM})\s*(?:kg|lbs?)?\s*(x|×|for|@)\s*(${NUM})((?:\s*,\s*\d+(?!\d)(?![.,]\d)(?!\s*(?:kg|lbs?|x|×|for|@)))*)`,
  'gi',
);

/**
 * The roles the phrase gives its numbers, by unit and position: a number before `kg`/`lb`, or before `x`, `×`, `for`
 * or `@`, is a load; one after them, or before `reps`, is reps; a list after the reps ("62,5 x 8, 8, 7") is more
 * reps. A number with no such cue ("60 8") has no role. If a unit or "reps" says the first number of a pair is reps
 * or the second is the load ("8 x 60 kg"), the pair is read the other way round.
 */
export function typedRoles(raw: string): TypedRoles {
  const text = raw.replace(THOUSANDS, ' ');
  const roles: TypedRoles = { loads: [], reps: [], ambiguous: [] };
  const marked = (re: RegExp) => new Set([...text.matchAll(re)].map(m => toNumber(m[1] ?? '')));
  const loadMarked = marked(LOAD_UNIT);
  const repsMarked = marked(REPS_WORD);
  for (const [, a = '', sep = '', b = '', tail = ''] of text.matchAll(PAIR)) {
    const [first, second] = [toNumber(a), toNumber(b)];
    const list = tail
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
      .map(Number);
    const cued = [first, second].some(n => loadMarked.has(n) || repsMarked.has(n));
    if (sep === '@' && !cued) {
      roles.ambiguous.push(first, second, ...list);
      continue;
    }
    const flipped = repsMarked.has(first) || (loadMarked.has(second) && !loadMarked.has(first));
    if (flipped) {
      roles.reps.push(first);
      roles.loads.push(second);
    } else {
      roles.loads.push(first);
      roles.reps.push(second, ...list);
    }
  }
  const unique = (values: number[]) => [...new Set(values)];
  return {
    loads: unique([...roles.loads, ...loadMarked]),
    reps: unique([...roles.reps, ...repsMarked]),
    ambiguous: unique(roles.ambiguous),
  };
}

/** Every `{ load, reps }` pair in a tool's input (an `expected` set is what the person saw, not a write). */
export function loadsAndReps(input: unknown): { load?: number; reps?: number }[] {
  if (Array.isArray(input)) return input.flatMap(loadsAndReps);
  if (typeof input !== 'object' || input === null) return [];
  const own = input as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const [load, reps] = [num(own.load), num(own.reps)];
  const here = load !== undefined || reps !== undefined ? [{ load, reps }] : [];
  const nested = Object.entries(own).filter(([key]) => key !== 'expected');
  return [...here, ...nested.flatMap(([, v]) => loadsAndReps(v))] as { load?: number; reps?: number }[];
}

/**
 * True when the phrase is unclear about a number's role ("8 @ 60" has no unit) or gives it one role (load or reps) and the input puts it in the other: "60 for 8" sent
 * as 8 kg for 60 reps. A number the phrase gives both roles, or none, is not swapped.
 */
export function swappedRoles(input: unknown, text: string): boolean {
  const { loads, reps, ambiguous } = typedRoles(text);
  const unclear = (n: number | undefined) => n !== undefined && ambiguous.some(v => sameNumber(v, Math.abs(n)));
  if (loadsAndReps(input).some(({ load, reps: r }) => unclear(load) || unclear(r))) return true;
  const only = (n: number, mine: number[], other: number[]) =>
    other.some(v => sameNumber(v, Math.abs(n))) && !mine.some(v => sameNumber(v, Math.abs(n)));
  return loadsAndReps(input).some(
    ({ load, reps: r }) => (load !== undefined && only(load, loads, reps)) || (r !== undefined && only(r, reps, loads)),
  );
}
