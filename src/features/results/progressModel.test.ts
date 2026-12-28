import { describe, expect, it } from 'vitest';
import type { ExerciseRecord } from '../../../lib/progress';
import { recordLine } from './progressModel';

const set = (load: string, reps: string) => ({ load, reps, date: '2026-12-08' });
const base = { id: 'x', name: 'X', kit: '' };

describe('recordLine', () => {
  it('shows the heaviest set and the estimated 1RM in the chosen units', () => {
    const r: ExerciseRecord = {
      ...base,
      heaviest: set('100', '2'),
      bodyweight: false,
      oneRepMax: { kg: 120, set: set('90', '10') },
    };
    expect(recordLine(r, 'metric')).toBe("Heaviest 100 kg × 2, Dec. 8 '26 · Est. 1RM 120 kg from 90 kg × 10");
    expect(recordLine(r, 'imperial')).toContain('Est. 1RM 264.6 lb');
  });

  it('does not name the set twice when the estimate is from the heaviest', () => {
    const top = set('100', '3');
    const r = { ...base, heaviest: top, bodyweight: false, oneRepMax: { kg: 110, set: top } };
    expect(recordLine(r, 'metric')).toBe("Heaviest 100 kg × 3, Dec. 8 '26 · Est. 1RM 110 kg");
  });

  it('leaves out the estimate for a single and the unit for bodyweight', () => {
    const single = set('100', '1');
    const one = { ...base, heaviest: single, bodyweight: false, oneRepMax: { kg: 100, set: single } };
    expect(recordLine(one, 'metric')).toBe("Heaviest 100 kg × 1, Dec. 8 '26");
    const bw = { ...base, heaviest: set('BW+10', '8'), bodyweight: true, oneRepMax: null };
    expect(recordLine(bw, 'metric')).toBe("Best BW+10 × 8, Dec. 8 '26");
  });
});
