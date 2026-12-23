import { describe, expect, it } from 'vitest';
import { toUpdateState } from './useUpdateStore';

describe('toUpdateState', () => {
  it('defaults to checking on, nothing tried, nothing found', () => {
    expect(toUpdateState(null)).toEqual({ checkOnSync: true, lastAttemptAt: null, available: null });
  });
  it('keeps a saved off switch, time and release', () => {
    const saved = {
      checkOnSync: false,
      lastAttemptAt: '2026-12-23T12:00:00.000Z',
      available: { version: '1.2.3', url: 'https://github.com/Mardzy/tallylift/releases/tag/v1.2.3' },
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
});
