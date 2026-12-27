import { describe, expect, it } from 'vitest';
import { titleFit } from './titleFit';

describe('titleFit', () => {
  it('tells a long title from a short one with a long word (#925)', () => {
    expect(titleFit('Underhand Lat Pulldown')).toBe('long');
    expect(titleFit('V-Bar Pressdown')).toBe('longWord');
    expect(titleFit('Measurements')).toBe('longWord');
    expect(titleFit('Cable Curl')).toBe('short');
  });
});
