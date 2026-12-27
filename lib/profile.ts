// The app's own profile fields live in one marked block of `athletes/<id>/profile.md`.
// Everything outside the block (the coach's interview notes, injuries, gym) is never touched.
// Values are stored metric (cm, kg); the UI converts to the chosen units.

import { ageOn, parseDateInput, todayIso } from './dates';

import { RANGES, formatHeight, heightUnit, inRange, toCm, toKg, weightUnit, type Units } from './units';
export type { Units };
export interface WeightEntry {
  date: string;
  kg: number;
}
/** Body measurements in cm. Every field is optional: a day can hold just a waist. */
export const MEASURES = [
  { key: 'neck', label: 'Neck' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'chest', label: 'Chest' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'armLeft', label: 'Upper arm, left' },
  { key: 'armRight', label: 'Upper arm, right' },
  { key: 'thighLeft', label: 'Thigh, left' },
  { key: 'thighRight', label: 'Thigh, right' },
  { key: 'calf', label: 'Calf' },
] as const;
export type MeasureKey = (typeof MEASURES)[number]['key'];
export type Measurement = { date: string } & Partial<Record<MeasureKey, number>>;

export interface Profile {
  age: number | null; // legacy: only used when there is no birth date
  birthDate: string | null; // ISO
  heightCm: number | null;
  goals: string[];
  weights: WeightEntry[]; // newest first
  measurements: Measurement[]; // newest first, cm
}

export const EMPTY_PROFILE: Profile = {
  age: null,
  birthDate: null,
  heightCm: null,
  goals: [],
  weights: [],
  measurements: [],
};

const START = '<!-- tallylift:profile -->';
const END = '<!-- /tallylift:profile -->';
const BLOCK = new RegExp(`${START}[\\s\\S]*?${END}(?:\\r?\\n)?`);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * How many app blocks the file holds, whole or torn: a merge can keep one start line and both ends. Only the first block
 * is read, so more than one hides data.
 */
export const profileBlocks = (markdown: string): number =>
  Math.max(markdown.split(START).length, markdown.split(END).length) - 1;

export function parseProfile(markdown: string | null): Profile {
  const m = markdown?.match(BLOCK);
  if (!m) return { ...EMPTY_PROFILE };
  const p: Profile = { ...EMPTY_PROFILE, goals: [], weights: [], measurements: [] };
  let part = '';
  // CRLF files (edited on Windows, or imported) must not lose fields (#913).
  for (const line of m[0].split(/\r?\n/)) {
    if (/^###\s+Goals/i.test(line)) part = 'goals';
    else if (/^###\s+Bodyweight/i.test(line)) part = 'weights';
    else if (/^###\s+Measurements/i.test(line)) part = 'measurements';
    else if (part === 'measurements') {
      const cells = line
        .split('|')
        .slice(1, -1)
        .map(c => c.trim());
      if (cells[0] && DATE.test(cells[0])) {
        const row: Measurement = { date: cells[0] };
        MEASURES.forEach(({ key }, i) => {
          const v = Number(cells[i + 1]);
          if (cells[i + 1] && Number.isFinite(v)) row[key] = v;
        });
        p.measurements.push(row);
      }
    } else if (part === 'goals') {
      const g = line.match(/^-\s+(.+)/);
      if (g) p.goals.push(g[1]!.trim());
    } else if (part === 'weights') {
      const w = line.match(/^\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([\d.]+)\s*\|/);
      if (w) p.weights.push({ date: w[1]!, kg: Number(w[2]) });
    } else {
      const f = line.match(/^-\s+(age|birth_date|height_cm):\s*(.*)$/);
      if (f?.[2]) {
        if (f[1] === 'age') p.age = Number(f[2]);
        else if (f[1] === 'birth_date') p.birthDate = DATE.test(f[2].trim()) ? f[2].trim() : null;
        else p.heightCm = Number(f[2]);
      }
    }
  }
  if (p.birthDate) p.age = null; // a stored age is only the legacy fallback
  p.weights.sort((a, b) => b.date.localeCompare(a.date));
  p.measurements.sort((a, b) => b.date.localeCompare(a.date));
  return p;
}

export function serializeProfile(p: Profile): string {
  const out = [START, '## App fields', ''];
  if (p.birthDate)
    out.push(`- birth_date: ${p.birthDate}`, `- age: ${ageOn(p.birthDate, todayIso())}`); // age kept for the coach; it is recomputed on every save
  else if (p.age !== null) out.push(`- age: ${p.age}`);
  if (p.heightCm !== null) out.push(`- height_cm: ${p.heightCm}`);
  out.push(
    '',
    '### Goals',
    '',
    ...p.goals.map(g => `- ${g}`),
    '',
    '### Bodyweight',
    '',
    '| Date | Weight kg |',
    '| --- | --- |',
  );
  for (const w of [...p.weights].sort((a, b) => b.date.localeCompare(a.date))) out.push(`| ${w.date} | ${w.kg} |`);
  out.push(
    '',
    '### Measurements',
    '',
    `| Date | ${MEASURES.map(m => `${m.label} cm`).join(' | ')} |`,
    `| --- |${MEASURES.map(() => ' --- |').join('')}`,
  );
  for (const m of [...p.measurements].sort((a, b) => b.date.localeCompare(a.date)))
    out.push(`| ${m.date} | ${MEASURES.map(({ key }) => m[key] ?? '').join(' | ')} |`);
  out.push('', END);
  return out.join('\n') + '\n';
}

/** Replace the app block (or append it) and leave every other byte alone. */
export function setProfile(markdown: string | null, p: Profile): string {
  const block = serializeProfile(p);
  const md = markdown ?? '';
  // Nothing changed: leave the file byte for byte as it is (a coach-only profile gets no empty block).
  if (markdown !== null && JSON.stringify(p) === JSON.stringify(parseProfile(md))) return md;
  if (BLOCK.test(md)) return md.replace(BLOCK, () => block);
  return md ? md.replace(/\n*$/, '\n\n') + block : block;
}

/** The age to show: computed from the birth date, else the old stored age. */
export const ageOf = (p: Pick<Profile, 'age' | 'birthDate'>): number | null =>
  p.birthDate ? ageOn(p.birthDate, todayIso()) : p.age;

export function validateDate(text: string, what: string): { error: string | null; iso?: string } {
  const iso = parseDateInput(text);
  if (!iso) return { error: `${what} must be a real date as yyyy-mm-dd` };
  if (iso > todayIso()) return { error: `${what} can't be in the future` };
  return { error: null, iso };
}

export function validateProfileFields(
  f: { birthDate: string; height: string; goals: string },
  units: Units,
): { errors: Record<string, string>; value?: { birthDate: string | null; heightCm: number | null; goals: string[] } } {
  const errors: Record<string, string> = {};
  let birthDate: string | null = null;
  let heightCm: number | null = null;
  if (f.birthDate.trim()) {
    const d = validateDate(f.birthDate, 'Date of birth');
    if (d.error) errors.birthDate = d.error;
    else if (ageOn(d.iso!, todayIso()) > 110) errors.birthDate = 'Date of birth is too far back';
    else if (ageOn(d.iso!, todayIso()) < 10) errors.birthDate = 'You must be at least 10';
    else birthDate = d.iso!;
  }
  if (f.height.trim()) {
    const h = Number(f.height);
    heightCm = toCm(h, units);
    const [lo, hi] = RANGES.height[units];
    if (!inRange(h, 'height', units))
      errors.height = `Height must be ${units === 'metric' ? `${lo} to ${hi} cm` : `${formatHeight(toCm(lo, units), units)} to ${formatHeight(toCm(hi, units), units)}`}`;
  }
  const goals = f.goals
    .split('\n')
    .map(g => g.trim())
    .filter(Boolean);
  if (goals.some(g => g.length > 200)) errors.goals = 'Each goal must be under 200 characters';
  return Object.keys(errors).length ? { errors } : { errors, value: { birthDate, heightCm, goals } };
}

/** `date` is yyyy-mm-dd as typed or picked. */
export function validateWeight(
  date: string,
  value: string,
  units: Units,
  existingDates: string[],
): { error: string | null; kg?: number; iso?: string } {
  const d = validateDate(date, 'Date');
  if (d.error) return { error: d.error };
  const v = Number(value);
  const kg = toKg(v, units);
  if (!value.trim() || !inRange(v, 'weight', units))
    return { error: `Weight must be ${RANGES.weight[units].join(' to ')} ${weightUnit(units)}` };
  if (existingDates.includes(d.iso!)) return { error: 'There is already an entry for that date. Edit it instead.' };
  return { error: null, kg, iso: d.iso! };
}

/** `values` are the typed numbers in the chosen units, by field; blank fields are skipped. */
export function validateMeasurement(
  date: string,
  values: Partial<Record<MeasureKey, string>>,
  units: Units,
  existingDates: string[],
): { errors: Record<string, string>; value?: Measurement } {
  const errors: Record<string, string> = {};
  const d = validateDate(date, 'Date');
  if (d.error) errors.date = d.error;
  else if (existingDates.includes(d.iso!)) errors.date = 'There is already an entry for that date. Edit it instead.';
  const m: Measurement = { date: d.iso ?? '' };
  const [lo, hi] = RANGES.measurement[units];
  for (const { key, label } of MEASURES) {
    const raw = (values[key] ?? '').trim();
    if (!raw) continue;
    const v = Number(raw);
    const cm = toCm(v, units);
    if (!inRange(v, 'measurement', units)) errors[key] = `${label} must be ${lo} to ${hi} ${heightUnit(units)}`;
    else m[key] = cm;
  }
  if (!errors.date && !MEASURES.some(({ key }) => m[key] !== undefined) && !Object.keys(errors).length)
    errors.form = 'Enter at least one measurement';
  return Object.keys(errors).length ? { errors } : { errors, value: m };
}
