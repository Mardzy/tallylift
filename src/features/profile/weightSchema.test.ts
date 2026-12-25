import { describe, expect, it } from 'vitest';
import { weightRange, weightSchema } from './weightSchema';

const check = (
  values: { date?: string; weight?: string },
  units: 'metric' | 'imperial' = 'metric',
  taken: string[] = [],
) => {
  const r = weightSchema(units, taken).safeParse({ date: '01/12/2026', weight: '80', ...values });
  return r.success ? [] : r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('weightSchema', () => {
  it('accepts a real date and a weight in range, with a comma or a point', () => {
    expect(check({})).toEqual([]);
    expect(check({ weight: '80,5' })).toEqual([]);
    expect(check({ weight: '20' })).toEqual([]);
    expect(check({ weight: '400' })).toEqual([]);
  });

  it('names what is wrong with the date', () => {
    expect(check({ date: '31/02/2026' })).toEqual(['date: form.date.invalid']);
    expect(check({ date: '' })).toEqual(['date: form.date.invalid']);
    expect(check({ date: '01/01/1850' })).toEqual(['date: form.date.tooOld']);
    expect(check({ date: '01/01/1900' })).toEqual([]);
    expect(check({ date: '01/01/2090' })).toEqual(['date: form.date.future']);
  });

  it('refuses a date that already has an entry', () => {
    expect(check({}, 'metric', ['2026-12-01'])).toEqual(['date: form.date.duplicate']);
    expect(check({ date: '02/12/2026' }, 'metric', ['2026-12-01'])).toEqual([]);
  });

  it('names what is wrong with the weight', () => {
    expect(check({ weight: '' })).toEqual(['weight: form.required']);
    expect(check({ weight: 'heavy' })).toEqual(['weight: form.number.invalid']);
    expect(check({ weight: '80.55' })).toEqual(['weight: form.weight.decimals']);
    expect(check({ weight: '82.456' })).toEqual(['weight: form.weight.decimals']);
    expect(check({ weight: '82,456' })).toEqual(['weight: form.weight.decimals']);
    expect(check({ weight: '19.9' })).toEqual(['weight: form.weight.tooLow']);
    expect(check({ weight: '400.5' })).toEqual(['weight: form.weight.tooHigh']);
  });

  it('checks the weight in lb when Units is imperial', () => {
    expect(check({ weight: '175' }, 'imperial')).toEqual([]);
    expect(check({ weight: '44' }, 'imperial')).toEqual(['weight: form.weight.tooLow']);
    expect(check({ weight: '881' }, 'imperial')).toEqual(['weight: form.weight.tooHigh']);
    expect(weightRange('imperial')).toEqual({ min: 45, max: 880, unit: 'lb' });
  });
});
