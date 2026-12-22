import { toCm, toKg, type Units } from '../../../lib/units';

export interface ParseNumberOptions {
  /** With `units`, the typed number is converted to what files hold: kg for weight, cm for height. */
  kind?: 'weight' | 'height';
  units?: Units;
}

// Digits first: ".5" and ",5" give null, because the coach's reader takes them as 5, not 0.5.
const NUMBER = /^-?\d+(?:[.,]\d*)?$/;
// A separator followed by exactly three digits at the end ("1,000", "1.000", ",500", "12345,678") could be a thousands
// mark or a decimal, so it is not guessed. The one exception is "0.500": a leading zero cannot be a thousands group, and
// the coach's typed-number reader (lib/agent/tools/provenance.ts) reads a dot as a decimal too. "0,500" stays ambiguous there.
const AMBIGUOUS = /[.,]\d{3}$/;
const ZERO_POINT = /^-?0\.\d{3}$/;

/**
 * A typed number: decimal comma or point ("82,5" and "82.5" are both 82.5). Only the ends are trimmed: a space inside
 * ("80 8", "1 080") could be two numbers, so it gives null. Also null for blank text, anything that is not one plain
 * number, and an ambiguous separator ("1,000"; "0.500" is 0.5, "0,500" is not).
 * With `kind` and `units`, a value typed in lb or in comes back as kg or cm through `lib/units.ts`.
 */
export function parseNumber(text: string, options: ParseNumberOptions = {}): number | null {
  const t = text.trim();
  if (!NUMBER.test(t) || (AMBIGUOUS.test(t) && !ZERO_POINT.test(t))) return null;
  const n = Number(t.replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const { kind, units } = options;
  if (!kind || !units) return n;
  return kind === 'weight' ? toKg(n, units) : toCm(n, units);
}
