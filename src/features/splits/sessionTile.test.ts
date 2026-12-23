import { describe, expect, it } from 'vitest';
import { sessionTile } from './sessionTile';

describe('sessionTile', () => {
  it('gives a known session its old colour, whatever the case', () => {
    expect(sessionTile('Push A')).toBe('blue');
    expect(sessionTile('push a')).toBe('blue');
  });
  it('gives any other session red', () => {
    expect(sessionTile('Hockey legs')).toBe('red');
  });
});
