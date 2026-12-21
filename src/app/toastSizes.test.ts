import { describe, expect, it } from 'vitest';
import { toastActionMin } from './toastSizes';

describe('toastSizes', () => {
  it('keeps the toast action at least 48 px, as the old toast did', () => {
    expect(toastActionMin).toBe('48px');
  });
});
