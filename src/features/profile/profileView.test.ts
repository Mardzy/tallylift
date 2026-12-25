import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE } from '../../../lib/profile';
import { buildProfileView } from './profileView';

const profile = {
  ...EMPTY_PROFILE,
  birthDate: '1990-06-15',
  heightCm: 180,
  goals: ['Bench 100 kg'],
  weights: [{ date: '2026-12-08', kg: 80 }],
  measurements: [{ date: '2026-12-01', waist: 86, neck: 40 }],
};

describe('buildProfileView', () => {
  it('shows metric as saved', () => {
    const v = buildProfileView(profile, 'metric');
    expect(v.birthDate).toBe('1990-06-15');
    expect(v.height).toBe('180 cm');
    expect(v.weights).toEqual([{ date: '2026-12-08', dateLabel: "Dec. 8 '26", value: '80 kg' }]);
    expect(v.measurements[0]?.value).toBe('Neck 40 cm · Waist 86 cm');
  });

  it('shows imperial in feet and inches and pounds, leaving the file in kg and cm', () => {
    const v = buildProfileView(profile, 'imperial');
    expect(v.height).toBe(`5'10.9"`);
    expect(v.weights[0]?.value).toBe('176.4 lb');
    expect(v.measurements[0]?.value).toBe('Neck 15.7 in · Waist 33.9 in');
  });

  it('marks what is missing with null', () => {
    const v = buildProfileView(EMPTY_PROFILE, 'metric');
    expect([v.birthDate, v.age, v.height]).toEqual([null, null, null]);
    expect(v.goals).toEqual([]);
  });
});
