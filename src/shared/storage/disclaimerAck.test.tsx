import { afterEach, describe, expect, it, vi } from 'vitest';
import { DISCLAIMER_KEY, DISCLAIMER_VERSION, readDisclaimerAck, recordDisclaimerAck } from './disclaimerAck';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('disclaimerAck', () => {
  it('has not agreed on a fresh device', () => {
    expect(readDisclaimerAck()).toBeNull();
  });

  it('remembers the version and the time of the agreement', () => {
    recordDisclaimerAck(new Date('2026-12-22T12:00:00Z'));
    expect(readDisclaimerAck()).toEqual({ version: DISCLAIMER_VERSION, at: '2026-12-22T12:00:00.000Z' });
  });

  it('reads a corrupt saved value as not agreed', () => {
    localStorage.setItem(DISCLAIMER_KEY, '{not json');
    expect(readDisclaimerAck()).toBeNull();
  });

  it('does not throw when storage refuses the write', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => recordDisclaimerAck()).not.toThrow();
    expect(readDisclaimerAck()).toBeNull();
  });
});
