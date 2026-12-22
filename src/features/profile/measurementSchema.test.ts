import { describe, expect, it } from 'vitest';
import { MEASURES } from '../../../lib/profile';
import { measurementRange, measurementSchema } from './measurementSchema';

const check = (values: Record<string, string>, units: 'metric' | 'imperial' = 'metric', taken: string[] = []) => {
  const r = measurementSchema(units, taken).safeParse({
    date: '01/12/2026',
    ...Object.fromEntries(MEASURES.map(({ key }) => [key, ''])),
    ...values,
  });
  return r.success ? [] : r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('measurementSchema', () => {
  it('accepts a real date with every field blank, or some filled, with a comma or a point', () => {
    expect(check({})).toEqual([]);
    expect(check({ waist: '84,5', neck: '38' })).toEqual([]);
  });

  it('names what is wrong with the date', () => {
    expect(check({ date: '31/02/2026' })).toEqual(['date: form.date.invalid']);
    expect(check({ date: '01/01/2090' })).toEqual(['date: form.date.future']);
    expect(check({}, 'metric', ['2026-12-01'])).toEqual(['date: form.date.duplicate']);
  });

  it('names what is wrong with a field, and which field', () => {
    expect(check({ neck: '5' })).toEqual(['neck: form.measurement.tooLow']);
    expect(check({ calf: '250.5' })).toEqual(['calf: form.measurement.tooHigh']);
    expect(check({ hips: 'wide' })).toEqual(['hips: form.number.invalid']);
    expect(check({ chest: '100.25' })).toEqual(['chest: form.number.decimals']);
  });

  it('checks inches when Units is imperial', () => {
    expect(check({ waist: '32' }, 'imperial')).toEqual([]);
    expect(check({ waist: '3' }, 'imperial')).toEqual(['waist: form.measurement.tooLow']);
    expect(check({ waist: '98.5' }, 'imperial')).toEqual(['waist: form.measurement.tooHigh']);
    expect(measurementRange('imperial')).toEqual({ min: 4, max: 98, unit: 'in' });
  });
});
