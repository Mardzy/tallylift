import { describe, expect, it } from 'vitest';
import { APP_VERSION } from '../version';
import { isNewer, toUpdateState } from './useUpdateStore';

describe('toUpdateState', () => {
  it('defaults to checking on, nothing tried, nothing found', () => {
    expect(toUpdateState(null)).toEqual({ checkOnSync: true, lastAttemptAt: null, available: null });
  });
  it('keeps a saved off switch, time and release', () => {
    const saved = {
      checkOnSync: false,
      lastAttemptAt: '2026-12-23T12:00:00.000Z',
      available: { version: '99.1.2', url: 'https://github.com/Mardzy/tallylift/releases/tag/v99.1.2' },
    };
    expect(toUpdateState(saved)).toEqual(saved);
  });
  it('drops values of the wrong shape', () => {
    expect(toUpdateState({ checkOnSync: 'no', lastAttemptAt: 5, available: { version: 1 } })).toEqual({
      checkOnSync: true,
      lastAttemptAt: null,
      available: null,
    });
  });
  it('forgets a saved release the installed app has caught up with', () => {
    const url = 'https://github.com/Mardzy/tallylift/releases/tag/v0.0.1';
    expect(toUpdateState({ available: { version: APP_VERSION, url } }).available).toBeNull();
    expect(toUpdateState({ available: { version: '0.0.1', url } }).available).toBeNull();
  });
});

describe('isNewer', () => {
  it('is true only for a higher version than the installed one', () => {
    expect(isNewer('99.0.0')).toBe(true);
    expect(isNewer(APP_VERSION)).toBe(false);
    expect(isNewer('not a version')).toBe(false);
  });
});
