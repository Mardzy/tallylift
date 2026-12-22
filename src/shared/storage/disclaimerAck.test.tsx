import { afterEach, describe, expect, it } from 'vitest';
import {
  DISCLAIMER_KEY,
  DISCLAIMER_VERSION,
  hasAgreedToDisclaimer,
  readDisclaimerAck,
  recordDisclaimerAck,
} from './disclaimerAck';

afterEach(() => localStorage.clear());

describe('disclaimerAck', () => {
  it('has not agreed on a fresh device', () => {
    expect(readDisclaimerAck()).toBeNull();
    expect(hasAgreedToDisclaimer()).toBe(false);
  });

  it('remembers the version and the time of the agreement', () => {
    recordDisclaimerAck(new Date('2026-12-22T12:00:00Z'));
    expect(readDisclaimerAck()).toEqual({ version: DISCLAIMER_VERSION, at: '2026-12-22T12:00:00.000Z' });
    expect(hasAgreedToDisclaimer()).toBe(true);
  });

  it('reads a corrupt or older saved value as not agreed', () => {
    localStorage.setItem(DISCLAIMER_KEY, '{not json');
    expect(readDisclaimerAck()).toBeNull();
    localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version: 0, at: '2026-01-01T00:00:00.000Z' }));
    expect(hasAgreedToDisclaimer()).toBe(false);
  });
});
