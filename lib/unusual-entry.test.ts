import { describe, expect, it } from 'vitest';
import { unusualEntry } from './unusual-entry.ts';

describe('unusualEntry', () => {
  it('is null at and below the thresholds', () => {
    expect(unusualEntry('1000', '100')).toBeNull();
    expect(unusualEntry('62.5', '8')).toBeNull();
    expect(unusualEntry('BW+10', '8')).toBeNull();
  });
  it('names the weight when it is above 1000 kg', () => {
    expect(unusualEntry('99999', '5')).toBe('load');
    expect(unusualEntry('1000.5', '5')).toBe('load');
    expect(unusualEntry('BW+2000', '5')).toBe('load');
  });
  it('names the reps when they are above 100', () => {
    expect(unusualEntry('60', '101')).toBe('reps');
    expect(unusualEntry('60', ' 1000 ')).toBe('reps');
  });
  it('names both', () => {
    expect(unusualEntry('5000', '500')).toBe('both');
  });
  it('never rejects: unreadable or empty input is not unusual', () => {
    expect(unusualEntry('', '')).toBeNull();
    expect(unusualEntry('BW', 'x')).toBeNull();
  });
});
