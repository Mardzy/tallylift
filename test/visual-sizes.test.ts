import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FULL_SIZE, SIZES } from '../e2e/visual/sizes.ts';

// The visual job's matrix groups in check.yml list the sizes by hand (screenshots.yml reads them from sizes.ts).
// A size missing from the matrix would never be compared, so the two must match.
describe('visual sizes', () => {
  it('check.yml compares every size in e2e/visual/sizes.ts', () => {
    const check = readFileSync('.github/workflows/check.yml', 'utf8');
    const groups = [...check.matchAll(/^\s+- \{ name: \w+, sizes: '([^']*)' \}$/gm)].map(m => m[1] ?? '');
    const matrix = groups.flatMap(g => g.split(' '));
    expect(matrix.sort()).toEqual(Object.keys(SIZES).sort());
  });

  it('phone portrait is the size that takes every screen', () => {
    expect(SIZES[FULL_SIZE]).toEqual({ width: 360, height: 740 });
  });
});
