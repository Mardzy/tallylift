import { describe, expect, it } from 'vitest';
import { surfaceMode } from './surfaceMode';

describe('surfaceMode', () => {
  it('is a sheet under 600 px, a panel to 1439 px and an inline panel from 1440 px', () => {
    expect(surfaceMode({ medium: false, wide: false })).toBe('sheet');
    expect(surfaceMode({ medium: true, wide: false })).toBe('panel');
    expect(surfaceMode({ medium: true, wide: true })).toBe('inline');
  });
});
