// "Your numbers only" (#120): an apply tool runs straight away only when every number in its input is one the person
// typed this turn. Anything else (a number the model inferred, rounded or made up) goes to a confirm card instead.
// There are no range or plausibility limits on purpose (Paul, 2026-12-20): a typed 300 kg is the person's call.

/** A run of digits with `.` or `,` between groups: "80", "62.5", "62,5", "8,8,7". */
const NUMBER_TOKEN = /\d+(?:[.,]\d+)*/g;
/** Equal for numbers a person writes (at most a few decimals), without float noise. */
const sameNumber = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/**
 * Every number in what the person typed, each read one way only, so a write must carry exactly what was typed.
 * A dot is a decimal point. One comma between two digit groups is a decimal comma: "62,5" is 62.5, never 62 or 5,
 * so a set logged as 62 kg or 5 reps from "62,5" waits for a confirm card. Two or more commas make a list of reps:
 * "8,8,7" is 8, 8 and 7 (so is "8, 8" with a space; "8,8" alone reads as 8.8 and asks first). Anything between
 * numbers separates them, so "80x8", "80×8", "80 for 8" and "80kg 8" all give 80 and 8.
 */
export function typedNumbers(text: string): number[] {
  return [...text.matchAll(NUMBER_TOKEN)].flatMap(([token]) => {
    const parts = token.split(',');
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
