import { toCm, toKg, type Units } from '../../../lib/units';

export interface ParseNumberOptions {
  /** With `units`, the typed number is converted to what files hold: kg for weight, cm for height. */
  kind?: 'weight' | 'height';
  units?: Units;
}

const NUMBER = /^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
// "1,000" or "1.000": a separator with exactly three digits after it could be a thousands mark, so it is not guessed.
const AMBIGUOUS = /^-?\d{1,3}[.,]\d{3}$/;

/**
 * A typed number: decimal comma or point ("82,5" and "82.5" are both 82.5). Returns null for blank text, anything that
 * is not one plain number, and a lone separator with three digits after it ("1,000"), which is ambiguous.
 * With `kind` and `units`, a value typed in lb or in comes back as kg or cm through `lib/units.ts`.
 */
export function parseNumber(text: string, options: ParseNumberOptions = {}): number | null {
  const t = text.replace(/[\s\u00a0]/g, '');
  if (!NUMBER.test(t) || AMBIGUOUS.test(t)) return null;
  const n = Number(t.replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const { kind, units } = options;
  if (!kind || !units) return n;
  return kind === 'weight' ? toKg(n, units) : toCm(n, units);
}
