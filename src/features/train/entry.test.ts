import { describe, expect, it } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { bumpValue, isDone, isValidEntry, isZeroReps, normLoad, prefill, shownSet, toStoredLoad } from './entry';

const row = (over: Partial<SessionRow> = {}): SessionRow => ({
  id: 'bench',
  name: 'Bench Press',
  kit: '',
  side: '',
  previous: ['60 × 8', '60 × 7'],
  previousDate: '21 Nov',
  goals: [
    { load: '62.5', reps: '8' },
    { load: '62.5', reps: '8' },
  ],
  did: null,
  ...over,
});

describe('prefill', () => {
  it('uses the target', () => expect(prefill(row(), 0)).toEqual({ load: '62.5', reps: '8' }));
  it('uses the logged set when editing', () =>
    expect(prefill(row({ did: ['65 × 9'] }), 0)).toEqual({ load: '65', reps: '9' }));
  it('falls back to the set before, then last time, for an extra set', () => {
    expect(prefill(row({ did: ['65 × 9', '65 × 7'] }), 2)).toEqual({ load: '65', reps: '7' });
    expect(prefill(row({ goals: [] }), 1)).toEqual({ load: '60', reps: '7' });
  });
  it('reads reps like "8+" as 8', () =>
    expect(prefill(row({ goals: [{ load: '40', reps: '8+' }] }), 0).reps).toBe('8'));
});

describe('isDone', () => {
  it('is done when every goal is logged', () => expect(isDone(row({ did: ['a × 1', 'b × 2'] }), [])).toBe(true));
  it('is done when marked by hand', () => expect(isDone(row(), ['bench'])).toBe(true));
  it('is not done otherwise', () => expect(isDone(row({ did: ['a × 1'] }), ['other'])).toBe(false));
});

describe('shownSet', () => {
  it('splits a logged set', () => expect(shownSet('62.5 × 8')).toEqual({ load: '62.5', reps: '8' }));
  it('is undefined for none', () => expect(shownSet(undefined)).toBeUndefined());
});

describe('normLoad and isValidEntry', () => {
  it('cleans spaces, case and the decimal comma', () => {
    expect(normLoad('bw - 5')).toBe('BW-5');
    expect(normLoad('62,5')).toBe('62.5');
  });
  it('accepts a weight and whole reps only', () => {
    expect(isValidEntry('62.5', '8')).toBe(true);
    expect(isValidEntry('BW+10', '8')).toBe(true);
    expect(isValidEntry('abc', '8')).toBe(false);
    expect(isValidEntry('62.5', '8.5')).toBe(false);
    expect(isValidEntry('60', '0')).toBe(false);
    expect(isZeroReps('0')).toBe(true);
    expect(isZeroReps('7')).toBe(false);
  });
});

describe('toStoredLoad', () => {
  it('gives back an untouched weight as it was', () =>
    expect(toStoredLoad('137.8', '137.8', '62.5', 'imperial')).toBe('62.5'));
  it('converts a typed weight', () => expect(toStoredLoad('80', '62.5', '62.5', 'metric')).toBe('80'));
});

describe('bumpValue', () => {
  it('steps up and down', () => {
    expect(bumpValue('62.5', 2.5)).toBe('65');
    expect(bumpValue('8', -1)).toBe('7');
  });
  it('never goes below 0 and reads text as 0', () => {
    expect(bumpValue('1', -2.5)).toBe('0');
  });
  it('reads a decimal comma', () => {
    expect(bumpValue('62,5', 2.5)).toBe('65');
    expect(bumpValue('62,5', -2.5)).toBe('60');
  });
  it('steps a bodyweight offset', () => {
    expect(bumpValue('BW', 2.5)).toBe('BW+2.5');
    expect(bumpValue('BW+10', 2.5)).toBe('BW+12.5');
    expect(bumpValue('BW+10', -2.5)).toBe('BW+7.5');
    expect(bumpValue('bw - 5', 2.5)).toBe('BW-2.5');
    expect(bumpValue('bw - 5', -2.5)).toBe('BW-7.5');
    expect(bumpValue('BW+2.5', -2.5)).toBe('BW');
  });
  it('keeps two decimals', () => expect(bumpValue('0.1', 0.2)).toBe('0.3'));
});
