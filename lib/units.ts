// Metric or imperial for display and typing. Files always hold kg (and cm); only the screen converts.
export type Units = 'metric' | 'imperial';
export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export const weightUnit = (u: Units) => (u === 'metric' ? 'kg' : 'lb');
export const heightUnit = (u: Units) => (u === 'metric' ? 'cm' : 'in');
export const loadStep = (u: Units) => (u === 'metric' ? 2.5 : 5);
// Stored with 2 decimals so a value typed in lb or in comes back unchanged (175 lb -> 79.38 kg -> 175 lb).
export const toKg = (v: number, u: Units) => Math.round((u === 'metric' ? v : v * KG_PER_LB) * 100) / 100;
export const fromKg = (kg: number, u: Units) => Math.round((u === 'metric' ? kg : kg / KG_PER_LB) * 10) / 10;
export const toCm = (v: number, u: Units) => Math.round((u === 'metric' ? v : v * CM_PER_IN) * 100) / 100;
export const fromCm = (cm: number, u: Units) => Math.round((u === 'metric' ? cm : cm / CM_PER_IN) * 10) / 10;

/** What the forms accept, in the units the person types. The limits are checked on the typed number, so the message
 * a form shows ("45 to 880 lb") is exactly the range it accepts. */
export const RANGES = {
  weight: { metric: [20, 400], imperial: [45, 880] }, // kg, lb
  height: { metric: [90, 250], imperial: [35, 98] }, // cm, total inches (2'11" to 8'2")
  measurement: { metric: [10, 250], imperial: [4, 98] }, // cm, in
} as const satisfies Record<string, Record<Units, readonly [number, number]>>;
export const inRange = (v: number, kind: keyof typeof RANGES, u: Units) =>
  Number.isFinite(v) && v >= RANGES[kind][u][0] && v <= RANGES[kind][u][1];

/** Forms take at most one decimal place (80.5 kg, 172.5 lb, 5'11.5"), so every accepted value shows again exactly as typed. */
export const oneDecimal = (n: number) => Number.isFinite(n) && Math.abs(n * 10 - Math.round(n * 10)) < 1e-6;
/** The error for a typed number with more than one decimal place, or null. Blank and non-numbers are left to the range checks. */
export const precisionError = (text: string, what: string): string | null => {
  const n = Number(text.trim());
  return text.trim() && Number.isFinite(n) && !oneDecimal(n) ? `${what} can have at most one decimal place` : null;
};

const NUM = /\d+(?:\.\d+)?/;
/** A logged load ("62.5", "BW+10") for the screen. Other text is left alone. */
export const showLoad = (load: string, u: Units): string =>
  u === 'metric' ? load : load.replace(NUM, n => trim(Number(n) / KG_PER_LB, 1));
/** A load typed in the chosen units, as it is written to the log (kg, at most 2 decimals so lb round-trips). */
export const storeLoad = (load: string, u: Units): string =>
  u === 'metric' ? load : load.replace(NUM, n => trim(Number(n) * KG_PER_LB, 2));
/** "62.5 × 8" -> its load part converted for the screen. */
export const showSet = (set: string, u: Units): string =>
  u === 'metric' ? set : set.replace(/^([^×]*)/, l => showLoad(l, u));

// One number: "1,000.5" (comma thousands), "2,5" (comma decimal) or "62.5".
const KG_NUM = String.raw`(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)`;
// Between the numbers of a range or list: "60-80", "60 to 80", "60/80", "60 or 80". Not a comma: "Week 3, 80 kg" is two things.
const KG_SEP = String.raw`(?:\s?[-–/]\s?|\s(?:to|and|or)\s)`;
// Not glued to a word, digit or decimal point before it, except a times sign ("5x100 kg", "5×100 kg").
const KG_TEXT = new RegExp(String.raw`(?<![\d.,A-WYZa-wyz_])${KG_NUM}(?:${KG_SEP}${KG_NUM})*\s?kg\b`, 'gi');
const lbOf = (n: string) => {
  const kg = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(n) ? n.replaceAll(',', '') : n.replace(',', '.');
  return trim(Number(kg) / KG_PER_LB, 1);
};
/**
 * Coach text written in kg ("add 2.5 kg", "60-80 kg", "60 to 80 kg", "5x100 kg") for the screen: every number of a
 * number, range or list that ends in "kg" becomes lb when imperial. Comma decimals ("2,5") and comma thousands
 * ("1,000") are read as such. Numbers without "kg" are left alone. The stored text stays kg.
 */
export const showKgText = (text: string, u: Units): string =>
  u === 'metric'
    ? text
    : text.replace(KG_TEXT, m =>
        m.replace(/\s?kg$/i, unit => unit.replace(/kg/i, 'lb')).replace(new RegExp(KG_NUM, 'g'), lbOf),
      );

/** Height for people: "180 cm", or 5'11" when imperial (never inches alone). */
export function formatHeight(cm: number, u: Units): string {
  if (u === 'metric') return `${fromCm(cm, u)} cm`;
  const { ft, inch } = splitInches(cm);
  return `${ft}'${inch}"`;
}
/** cm -> whole feet and the remaining inches (one decimal). */
export function splitInches(cm: number): { ft: number; inch: number } {
  const total = Math.round((cm / CM_PER_IN) * 10) / 10;
  let ft = Math.floor(total / 12);
  let inch = Math.round((total - ft * 12) * 10) / 10;
  if (inch >= 12) {
    ft += 1;
    inch = 0;
  }
  return { ft, inch };
}

/** Typed imperial height -> total inches as text: 5'8", 5 8, 5ft 8in, 5-8; a lone number is feet below 10, else inches. "" stays "". */
export function parseImperialHeight(text: string): string {
  const t = text.trim();
  if (!t) return '';
  const m = t.match(/^(\d+)\s*(?:'|’|ft|feet|foot|-|\s)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|”|''|in|inch|inches)?)?$/i);
  if (m) return Number(m[2] ?? 0) >= 12 ? 'NaN' : String(Number(m[1]) * 12 + Number(m[2] ?? 0)); // inches are the remainder, 0 to 11.9
  const lone = t.match(/^(\d+(?:\.\d+)?)\s*(?:"|in|inches)?$/i);
  if (lone) return Number(lone[1]) < 10 ? String(Number(lone[1]) * 12) : lone[1]!;
  return 'NaN';
}
