import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE } from '../../../lib/profile';
import { ageFromText, profileFieldsFrom, valuesFromProfile } from './profileForm';

const profile = { ...EMPTY_PROFILE, birthDate: '1990-06-15', heightCm: 180.3, goals: ['Squat 140 kg', 'Run 5 km'] };

describe('profile form values', () => {
  it('starts from the saved profile in the chosen units', () => {
    expect(valuesFromProfile(profile, 'metric')).toEqual({
      birthDate: '15/06/1990',
      height: '180.3',
      goals: 'Squat 140 kg\nRun 5 km',
    });
    expect(valuesFromProfile(profile, 'imperial').height).toBe(`5'11"`);
    expect(valuesFromProfile(EMPTY_PROFILE, 'metric')).toEqual({ birthDate: '', height: '', goals: '' });
  });

  it('writes what the file holds: ISO date, cm, trimmed goals', () => {
    expect(profileFieldsFrom({ birthDate: '15/06/1990', height: '180,3', goals: ' A \n\nB ' }, 'metric')).toEqual({
      birthDate: '1990-06-15',
      heightCm: 180.3,
      goals: ['A', 'B'],
    });
    expect(profileFieldsFrom({ birthDate: '', height: '', goals: '' }, 'metric')).toEqual({
      birthDate: null,
      heightCm: null,
      goals: [],
    });
  });

  it('round-trips an imperial height exactly', () => {
    const values = valuesFromProfile({ ...EMPTY_PROFILE, heightCm: 180.34 }, 'imperial');
    const cm = profileFieldsFrom({ birthDate: '', height: values.height, goals: '' }, 'imperial').heightCm;
    expect(valuesFromProfile({ ...EMPTY_PROFILE, heightCm: cm }, 'imperial').height).toBe(values.height);
  });

  it('reads the age only from a real date', () => {
    expect(ageFromText('31/02/1990')).toBeNull();
    expect(ageFromText('15/06/1990')).toBeGreaterThan(30);
  });

  it('shows no age for a future date or one too far back', () => {
    expect(ageFromText('31/12/2999')).toBeNull();
    expect(ageFromText('01/01/1800')).toBeNull();
  });

  it('treats the age limits and birthdays exactly, for a fixed today', () => {
    const today = '2026-06-15';
    expect(ageFromText('15/06/1916', today)).toBe(110);
    expect(ageFromText('14/06/1915', today)).toBeNull();
    expect(ageFromText('15/06/2026', today)).toBe(0);
    expect(ageFromText('16/06/2026', today)).toBeNull();
    expect(ageFromText('29/02/2000', '2026-02-28')).toBe(25);
    expect(ageFromText('29/02/2000', '2026-03-01')).toBe(26);
  });
});
