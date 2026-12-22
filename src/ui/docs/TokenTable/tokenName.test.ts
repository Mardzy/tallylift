import { describe, expect, it } from 'vitest';
import { tokenName } from './tokenName';

describe('tokenName', () => {
  it('reads the name out of a Fluent token reference', () => {
    expect(tokenName('var(--colorNeutralBackground1)')).toBe('colorNeutralBackground1');
  });

  it('returns anything else as it is', () => {
    expect(tokenName('48px')).toBe('48px');
    expect(tokenName('var(--a) / var(--b)')).toBe('var(--a) / var(--b)');
  });
});
