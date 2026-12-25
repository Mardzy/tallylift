import { describe, expect, it } from 'vitest';
import { joinDictated } from './joinDictated';

describe('joinDictated', () => {
  it('uses the heard words alone for an empty box', () => {
    expect(joinDictated('', '80 for 8')).toBe('80 for 8');
  });
  it('adds one space after typed text', () => {
    expect(joinDictated('bench', '80 for 8')).toBe('bench 80 for 8');
  });
  it('adds none after a space or a new line', () => {
    expect(joinDictated('bench ', '80')).toBe('bench 80');
    expect(joinDictated('bench\n', '80')).toBe('bench\n80');
  });
  it('leaves the text alone when nothing was heard', () => {
    expect(joinDictated('bench', '')).toBe('bench');
  });
});
