import { describe, expect, it } from 'vitest';
import { match } from '../../routes';
import { routeSegment } from './routeSegment';

describe('routeSegment', () => {
  it('encodes like encodeURIComponent for ordinary names', () => {
    expect(routeSegment('A/B')).toBe('A%2FB');
    expect(routeSegment('Pull day')).toBe('Pull%20day');
    expect(routeSegment('newer')).toBe('newer');
  });

  it.each(['new', '~edit', '~popular'])('escapes the reserved name %s so it is not a fixed segment', name => {
    const segment = routeSegment(name);
    expect(segment).not.toBe(name);
    expect(match('splits/new', `splits/${segment}`)).toBeNull();
    expect(match('splits/~edit', `splits/${segment}`)).toBeNull();
    expect(match('splits/~popular', `splits/${segment}`)).toBeNull();
    expect(match('exercises/new', `exercises/${segment}`)).toBeNull();
    expect(match('splits/:session', `splits/${segment}`)).toEqual({ session: name });
  });
});
