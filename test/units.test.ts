// Silo 6: units. Files hold kg and cm; the screen shows kg/cm or lb/in. Every value a form accepts
// (one decimal place at most, inside the form's range) must come back exactly as typed after it is stored.
import { describe, expect, test } from 'vitest';
import {
  formatHeight,
  fromCm,
  fromKg,
  oneDecimal,
  showKgText,
  parseImperialHeight,
  precisionError,
  showLoad,
  showSet,
  splitInches,
  storeLoad,
  toCm,
  toKg,
  type Units,
} from '../lib/units';
import { validateMeasurement, validateProfileFields, validateWeight } from '../lib/profile';

/** lo..hi in steps of 0.1, as exact one-decimal numbers. */
const tenths = (lo: number, hi: number) =>
  Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => Math.round(lo * 10 + i) / 10);
/** The values that fail the round trip; [] when every one passes. */
const broken = <T>(values: T[], ok: (v: T) => boolean) => values.filter(v => !ok(v));

describe('bodyweight: kg and lb', () => {
  // The bodyweight form accepts 20 to 400 kg, which is 45 to 880 lb once shown in lb.
  test.each([
    ['metric', 20, 400],
    ['imperial', 45, 880],
  ] as [Units, number, number][])('every %s value from %d to %d round-trips', (u, lo, hi) => {
    const values = tenths(lo, hi);
    expect(validateWeight('01/12/2026', String(lo - 0.1), u, []).error).toMatch(/^Weight must be/);
    expect(validateWeight('01/12/2026', String(hi + 0.1), u, []).error).toMatch(/^Weight must be/);
    expect(broken(values, v => fromKg(toKg(v, u), u) === v)).toEqual([]);
    expect(broken(values, v => validateWeight('01/12/2026', String(v), u, []).error === null)).toEqual([]);
  });

  test('the range limits are the ones the form names', () => {
    expect(validateWeight('01/12/2026', '19.9', 'metric', []).error).toBe('Weight must be 20 to 400 kg');
    expect(validateWeight('01/12/2026', '400.1', 'metric', []).error).toBe('Weight must be 20 to 400 kg');
    expect(validateWeight('01/12/2026', '44.9', 'imperial', []).error).toBe('Weight must be 45 to 880 lb');
    expect(validateWeight('01/12/2026', '880.1', 'imperial', []).error).toBe('Weight must be 45 to 880 lb'); // 399.2 kg: the lb limit holds, not the kg one
  });

  test('files hold kg with at most two decimals', () => {
    expect(toKg(175, 'imperial')).toBe(79.38);
    expect(toKg(172.5, 'imperial')).toBe(78.24);
    expect(toKg(80.5, 'metric')).toBe(80.5);
    expect(broken(tenths(45, 880), v => oneDecimal(toKg(v, 'imperial') * 10))).toEqual([]);
  });

  test('switching units shows the stored kg in lb and back', () => {
    expect(fromKg(78.24, 'imperial')).toBe(172.5);
    expect(fromKg(78.24, 'metric')).toBe(78.2);
    expect(fromKg(80, 'imperial')).toBe(176.4);
  });
});

describe('height: cm and ft-in', () => {
  test('every metric height from 90 to 250 cm round-trips', () => {
    const values = tenths(90, 250);
    expect(broken(values, v => fromCm(toCm(v, 'metric'), 'metric') === v)).toEqual([]);
    expect(broken(values, v => formatHeight(toCm(v, 'metric'), 'metric') === `${v} cm`)).toEqual([]);
    expect(
      broken(
        values,
        v => validateProfileFields({ birthDate: '', height: String(v), goals: '' }, 'metric').value?.heightCm === v,
      ),
    ).toEqual([]);
  });

  // Every foot and tenth of an inch the form takes: 2'11" (35 in) to 8'2" (98 in).
  const inches = tenths(35, 98);
  const typed = (total: number) => {
    const ft = Math.floor(total / 12);
    return `${ft}'${Math.round((total - ft * 12) * 10) / 10}"`;
  };

  test('every imperial height from 2\'11" to 8\'2" round-trips, as typed and as shown', () => {
    expect(broken(inches, v => parseImperialHeight(typed(v)) === String(v))).toEqual([]);
    expect(
      broken(inches, v => {
        const s = splitInches(toCm(v, 'imperial'));
        return Math.round((s.ft * 12 + s.inch) * 10) / 10 === v;
      }),
    ).toEqual([]);
    expect(broken(inches, v => formatHeight(toCm(v, 'imperial'), 'imperial') === typed(v))).toEqual([]);
    expect(
      broken(
        inches,
        v =>
          validateProfileFields({ birthDate: '', height: parseImperialHeight(typed(v)), goals: '' }, 'imperial').value
            ?.heightCm === toCm(v, 'imperial'),
      ),
    ).toEqual([]);
  });

  test('never shows inches alone, and never 12 inches', () => {
    expect(
      broken(
        inches,
        v =>
          /^\d'\d{1,2}(\.\d)?"$/.test(formatHeight(toCm(v, 'imperial'), 'imperial')) &&
          splitInches(toCm(v, 'imperial')).inch < 12,
      ),
    ).toEqual([]);
    expect(formatHeight(182.88, 'imperial')).toBe(`6'0"`);
    expect(formatHeight(182.6, 'imperial')).toBe(`5'11.9"`);
    expect(formatHeight(182.86, 'imperial')).toBe(`6'0"`); // 71.99 in rounds up into the next foot
    expect(formatHeight(180.34, 'imperial')).toBe(`5'11"`);
  });

  test.each([
    [`5'8"`, '68'],
    ['5 8', '68'],
    ['5ft 8in', '68'],
    ['5-8', '68'],
    ['5’8”', '68'],
    ['5 feet 8 inches', '68'],
    ["5'11.5", '71.5'],
    ['6', '72'],
    ["6'", '72'],
    ['70', '70'],
    [`70"`, '70'],
    ['70 in', '70'],
    ['', ''],
    ['5 12', 'NaN'],
    ['five', 'NaN'],
    ["5'8'9", 'NaN'],
  ])('parses %j as %j inches', (text, total) => expect(parseImperialHeight(text)).toBe(total));

  test('the range limits are the ones the form names', () => {
    const err = (h: string, u: Units) =>
      validateProfileFields({ birthDate: '', height: u === 'metric' ? h : parseImperialHeight(h), goals: '' }, u).errors
        .height;
    expect(err('89.9', 'metric')).toBe('Height must be 90 to 250 cm');
    expect(err('250.1', 'metric')).toBe('Height must be 90 to 250 cm');
    expect(err(`2'10.9"`, 'imperial')).toBe(`Height must be 2'11" to 8'2"`);
    expect(err(`8'2.1"`, 'imperial')).toBe(`Height must be 2'11" to 8'2"`);
    expect(err(`8'2"`, 'imperial')).toBeUndefined();
    expect(err(`2'11"`, 'imperial')).toBeUndefined();
  });
});

describe('measurements: cm and in', () => {
  test.each([
    ['metric', 10, 250],
    ['imperial', 4, 98],
  ] as [Units, number, number][])('every %s value from %d to %d round-trips in every field', (u, lo, hi) => {
    const values = tenths(lo, hi);
    expect(broken(values, v => fromCm(toCm(v, u), u) === v)).toEqual([]);
    expect(
      broken(values, v => {
        const r = validateMeasurement('01/12/2026', { neck: String(v), calf: String(v) }, u, []);
        return r.value?.neck === toCm(v, u) && fromCm(r.value.calf!, u) === v;
      }),
    ).toEqual([]);
  });

  test('the range limits are the ones the form names', () => {
    expect(validateMeasurement('01/12/2026', { waist: '9.9' }, 'metric', []).errors.waist).toBe(
      'Waist must be 10 to 250 cm',
    );
    expect(validateMeasurement('01/12/2026', { waist: '3.9' }, 'imperial', []).errors.waist).toBe(
      'Waist must be 4 to 98 in',
    );
    expect(validateMeasurement('01/12/2026', { waist: '98.1' }, 'imperial', []).errors.waist).toBe(
      'Waist must be 4 to 98 in',
    );
  });
});

describe('logged loads', () => {
  test('every lb load from 0 to 2000 in tenths is stored in kg and shown again unchanged', () => {
    expect(broken(tenths(0, 2000).map(String), v => showLoad(storeLoad(v, 'imperial'), 'imperial') === v)).toEqual([]);
    expect(
      broken(
        tenths(0, 2000).map(v => `BW+${v}`),
        v => showLoad(storeLoad(v, 'imperial'), 'imperial') === v,
      ),
    ).toEqual([]);
  });

  test('metric loads and text pass through untouched', () => {
    for (const load of ['62.5', '31.25', 'BW', 'BW+10', 'BW-20', 'band']) {
      expect(storeLoad(load, 'metric')).toBe(load);
      expect(showLoad(load, 'metric')).toBe(load);
    }
    expect(storeLoad('100', 'imperial')).toBe('45.36');
    expect(showSet('45.36 × 8', 'imperial')).toBe('100 × 8');
    expect(showSet('62.5 × 8', 'metric')).toBe('62.5 × 8');
  });
});

describe('one decimal place at most', () => {
  test.each([
    ['80', null],
    ['80.5', null],
    ['', null],
    ['abc', null],
    ['80.25', 'Weight can have at most one decimal place'],
    ['0.05', 'Weight can have at most one decimal place'],
  ])('%j', (text, error) => {
    expect(precisionError(text, 'Weight')).toBe(error);
  });

  test('a value with two decimals would not show again as typed, which is why the forms refuse it', () => {
    expect(fromKg(toKg(80.25, 'metric'), 'metric')).not.toBe(80.25);
  });
});

describe('showKgText', () => {
  test('converts each number followed by kg, singles and ranges, when imperial', () => {
    expect(showKgText('Add 2.5 kg to squat, 60-80 kg range, 100kg top set', 'imperial')).toBe(
      'Add 5.5 lb to squat, 132.3-176.4 lb range, 220.5lb top set',
    );
  });

  test('leaves numbers without kg, other words and metric text alone', () => {
    expect(showKgText('3 sets of 8, week 12, kgs, 5 kgf', 'imperial')).toBe('3 sets of 8, week 12, kgs, 5 kgf');
    expect(showKgText('Add 2.5 kg', 'metric')).toBe('Add 2.5 kg');
  });

  test.each([
    ['60 to 80 kg', '132.3 to 176.4 lb'],
    ['60/80 kg', '132.3/176.4 lb'],
    ['Week 3, 80 kg', 'Week 3, 176.4 lb'],
    ['2026-11-21, 80 kg', '2026-11-21, 176.4 lb'],
    ['3 sets, 100 kg', '3 sets, 220.5 lb'],
    ['60-70-80 kg', '132.3-154.3-176.4 lb'],
    ['60 or 80 kg', '132.3 or 176.4 lb'],
    ['add 2,5 kg', 'add 5.5 lb'],
    ['1,000 kg', '2204.6 lb'],
    ['1,000.5 kg', '2205.7 lb'],
    ['5x100 kg', '5x220.5 lb'],
    ['5×100 kg', '5×220.5 lb'],
    ['week 3: 100 kg, 5 sets', 'week 3: 220.5 lb, 5 sets'],
  ])('%j', (text, shown) => {
    expect(showKgText(text, 'imperial')).toBe(shown);
  });
});
