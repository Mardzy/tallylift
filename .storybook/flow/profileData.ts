import { setProfile, type Profile } from '../../lib/profile';
import { sampleFiles } from '../../src/data/sample';

const PROFILE = 'athletes/sam/profile.md';

/** Made-up Sam: a birth date (the age shown is worked out from it), height, two goals, three weigh-ins and two measurement days (all stored in kg and cm). */
const SAM: Profile = {
  age: null,
  birthDate: '1990-05-01',
  heightCm: 178,
  goals: ['Get stronger', 'Pull-up for reps'],
  weights: [
    { date: '2026-12-04', kg: 80.5 },
    { date: '2026-11-27', kg: 81.2 },
    { date: '2026-11-20', kg: 81.9 },
  ],
  measurements: [
    { date: '2026-12-04', chest: 101, waist: 82, armLeft: 36.5, armRight: 37 },
    { date: '2026-11-06', chest: 100, waist: 83.5 },
  ],
};

/** The sample data with Sam's profile filled in: About you, Bodyweight and Measurements all have entries. */
export const filledProfile: Record<string, string> = {
  ...sampleFiles,
  [PROFILE]: setProfile(sampleFiles[PROFILE] ?? null, SAM),
};
