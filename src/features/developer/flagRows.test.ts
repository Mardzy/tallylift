import { describe, expect, it } from 'vitest';
import { FLAG_NAMES } from '../../shared/flags';
import { flagRows } from './flagRows';

describe('flagRows', () => {
  it('lists every flag with its default when nothing is overridden', () => {
    const rows = flagRows({});
    expect(rows.map(r => r.name)).toEqual(FLAG_NAMES);
    expect(rows.every(r => r.on === r.defaultOn)).toBe(true);
  });

  it('shows an override', () => {
    expect(flagRows({ flagExample: true }).find(r => r.name === 'flagExample')?.on).toBe(true);
  });
});
