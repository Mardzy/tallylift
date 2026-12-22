import { describe, expect, it } from 'vitest';
import { heightRange, profileSchema } from './profileSchema';

const check = (
  values: { birthDate?: string; height?: string; goals?: string },
  units: 'metric' | 'imperial' = 'metric',
) => {
  const r = profileSchema(units).safeParse({ birthDate: '', height: '', goals: '', ...values });
  return r.success ? [] : r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('profileSchema', () => {
  it('accepts a blank form and good values', () => {
    expect(check({})).toEqual([]);
    expect(check({ birthDate: '15/06/1990', height: '180', goals: 'Bench 100 kg' })).toEqual([]);
  });

  it('names what is wrong with a date of birth', () => {
    expect(check({ birthDate: '31/02/1990' })).toEqual(['birthDate: form.date.invalid']);
    expect(check({ birthDate: '01/01/2090' })).toEqual(['birthDate: form.date.future']);
    expect(check({ birthDate: '01/01/1800' })).toEqual(['birthDate: form.birthDate.tooOld']);
    expect(check({ birthDate: `01/01/${new Date().getFullYear()}` })).toEqual(['birthDate: form.birthDate.tooYoung']);
  });

  it('checks the height in cm, with a comma or a point', () => {
    expect(check({ height: '180,5' })).toEqual([]);
    expect(check({ height: '80' })).toEqual(['height: form.height.tooLow']);
    expect(check({ height: '300' })).toEqual(['height: form.height.tooHigh']);
    expect(check({ height: 'tall' })).toEqual(['height: form.number.invalid']);
    expect(check({ height: '180.55' })).toEqual(['height: form.number.decimals']);
  });

  it('reads imperial height as feet and inches', () => {
    expect(check({ height: `5'11"` }, 'imperial')).toEqual([]);
    expect(check({ height: '5 8' }, 'imperial')).toEqual([]);
    expect(check({ height: `1'0"` }, 'imperial')).toEqual(['height: form.height.tooLow']);
    expect(check({ height: `5'12"` }, 'imperial')).toEqual(['height: form.height.imperialFormat']);
    expect(check({ height: 'tall' }, 'imperial')).toEqual(['height: form.height.imperialFormat']);
  });

  it('speaks of feet and inches when imperial', () => {
    expect(heightRange('metric')).toEqual({ min: 90, max: 250, unit: 'cm' });
    expect(heightRange('imperial')).toMatchObject({ minText: `2'11"`, maxText: `8'2"` });
  });

  it('limits each goal to 200 characters', () => {
    expect(check({ goals: `ok\n${'x'.repeat(201)}` })).toEqual(['goals: form.goals.tooLong']);
  });
});
