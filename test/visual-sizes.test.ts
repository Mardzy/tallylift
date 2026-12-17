import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FULL_SIZE, SIZES } from '../e2e/visual/sizes.ts';

// The visual job's matrix in check.yml lists the sizes by hand (screenshots.yml reads them from sizes.ts).
// A size missing from the matrix would never be compared, so the two must match.
describe('visual sizes', () => {
  it('check.yml compares every size in e2e/visual/sizes.ts', () => {
    const check = readFileSync('.github/workflows/check.yml', 'utf8');
    const list = /^\s+size: \[(.*)\]$/m.exec(check)?.[1] ?? '';
    const matrix = list.split(',').map(s => s.trim());
    expect(matrix).toEqual(Object.keys(SIZES));
  });

  it('phone portrait is the size that takes every screen', () => {
    expect(SIZES[FULL_SIZE]).toEqual({ width: 360, height: 740 });
  });
});
