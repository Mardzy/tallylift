// A save keeps what it did not change: CRLF files (#913) and values shown rounded in imperial units (#917).
import { describe, expect, it } from 'vitest';
import { parseProfile, serializeProfile, setProfile, EMPTY_PROFILE } from '../lib/profile.ts';
import { measurementFrom, valuesFromMeasurement } from '../src/features/profile/measurementFormValues.ts';
import { profileFieldsFrom, valuesFromProfile } from '../src/features/profile/profileForm.ts';

const profile = {
  ...EMPTY_PROFILE,
  birthDate: '1990-06-15',
  heightCm: 180,
  weights: [{ date: '2026-12-01', kg: 80 }],
};

describe('profile.md with Windows line endings', () => {
  const crlf = `# Sam\r\n\r\n${serializeProfile(profile).replace(/\n/g, '\r\n')}\r\nAfter.\r\n`;

  it('reads birth date, height and bodyweight', () => {
    expect(parseProfile(crlf)).toMatchObject({ birthDate: '1990-06-15', heightCm: 180, weights: profile.weights });
  });

  it('keeps them on the next save, without growing a blank line', () => {
    const saved = setProfile(crlf, { ...parseProfile(crlf), goals: ['Row'] });
    expect(parseProfile(saved)).toMatchObject({ birthDate: '1990-06-15', heightCm: 180 });
    expect(saved).toContain('<!-- /tallylift:profile -->\n\r\nAfter.');
  });
});

describe('saving unchanged values in imperial units', () => {
  it('keeps the stored measurements, and converts only what was retyped', () => {
    const old = { date: '2026-12-01', waist: 80, chest: 100 };
    const values = valuesFromMeasurement(old, 'imperial');
    expect(measurementFrom(values, 'imperial', old)).toEqual(old);
    expect(measurementFrom({ ...values, waist: '32' }, 'imperial', old)).toEqual({ ...old, waist: 81.28 });
  });

  it('keeps the stored height', () => {
    const values = valuesFromProfile(profile, 'imperial');
    expect(profileFieldsFrom(values, 'imperial', profile).heightCm).toBe(180);
    expect(profileFieldsFrom({ ...values, height: '5 10.9' }, 'imperial', { ...profile, heightCm: 180 }).heightCm).toBe(
      180,
    );
    expect(profileFieldsFrom({ ...values, height: `6'0"` }, 'imperial', profile).heightCm).toBe(182.88);
  });
});
