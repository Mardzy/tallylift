import { describe, expect, it } from 'vitest';
import { COACH } from './coach';

describe('COACH', () => {
  it('names the athlete as the default and ends with a newline', () => {
    const text = COACH('me');
    expect(text.endsWith('\n')).toBe(true);
    expect(JSON.parse(text)).toEqual({
      schema: 1,
      units: 'kg',
      language: 'en',
      default_athlete: 'me',
      athletes: { me: { name: 'Me' } },
    });
  });
});
