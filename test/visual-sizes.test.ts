import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FULL_SIZE, SIZES } from '../e2e/visual/sizes.ts';

// check.yml names the sizes by hand (screenshots.yml reads them from sizes.ts): the `visual` job gates a PR on the
// phone size, and the `visual-more` matrix groups cover the rest after a merge. A size missing from both would never
// be compared, so together they must match.
describe('visual sizes', () => {
  it('check.yml compares every size in e2e/visual/sizes.ts', () => {
    const check = readFileSync('.github/workflows/check.yml', 'utf8');
    const groups = [...check.matchAll(/^\s+- \{ name: [\w-]+, sizes: '([^']*)' \}$/gm)].map(m => m[1] ?? '');
    const matrix = ['phone', ...groups.flatMap(g => g.split(' '))];
    expect(check).toContain('--project=visual-phone');
    expect(matrix.sort()).toEqual(Object.keys(SIZES).sort());
  });

  it('phone portrait is the size that takes every screen', () => {
    expect(SIZES[FULL_SIZE]).toEqual({ width: 360, height: 740 });
  });
});
