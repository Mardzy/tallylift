import { describe, expect, it } from 'vitest';
import { sessionTile } from './sessionTile';

describe('sessionTile', () => {
  it('uses the session colour, whatever the case', () => {
    expect(sessionTile('Pull A')).toBe('red');
    expect(sessionTile('legs')).toBe('orange');
    expect(sessionTile('Push B')).toBe('green');
  });
  it('is red for a session it does not know', () => {
    expect(sessionTile('Full body')).toBe('red');
  });
});
