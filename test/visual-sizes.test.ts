import { describe, expect, it } from 'vitest';
import { FULL_SIZE, SIZES } from '../e2e/visual/sizes.ts';
import { SIZE_GROUPS } from '../scripts/ci-affected.ts';

// screenshots.yml reads the sizes from sizes.ts; scripts/ci-affected.ts, which makes check.yml's screenshot jobs, is run
// on its own from a temporary folder, so it names them by hand. A size missing there would never be compared.
describe('visual sizes', () => {
  it('ci-affected.ts compares every size in e2e/visual/sizes.ts', () => {
    expect(SIZE_GROUPS.flatMap(g => g.sizes).sort()).toEqual(Object.keys(SIZES).sort());
  });

  it('phone portrait is the size that takes every screen', () => {
    expect(SIZES[FULL_SIZE]).toEqual({ width: 360, height: 740 });
  });
});
