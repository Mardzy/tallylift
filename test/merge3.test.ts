import { describe, expect, it } from 'vitest';
import { merge3 } from '../lib/store/merge3.ts';

const base = '# Push\n\n## Plan\n- Bench: 80x5\n- Row: 60x8\n\n## Actual\n- Bench: 80x5, 80x5\n';

describe('merge3', () => {
  it('takes whichever side changed when only one did', () => {
    expect(merge3(base, base + 'x\n', base)).toBe(base + 'x\n');
    expect(merge3(base, base, base + 'y\n')).toBe(base + 'y\n');
  });

  it('combines edits on different lines', () => {
    const mine = base.replace('- Bench: 80x5, 80x5\n', '- Bench: 80x5, 80x5, 80x4\n');
    const theirs = base.replace('- Row: 60x8', '- Row: 62.5x8');
    expect(merge3(base, mine, theirs)).toBe(mine.replace('- Row: 60x8', '- Row: 62.5x8'));
  });

  it('combines a line added at the end with an edit at the top', () => {
    const mine = base + '- Row: 60x8\n';
    const theirs = base.replace('# Push', '# Push A');
    expect(merge3(base, mine, theirs)).toBe(theirs + '- Row: 60x8\n');
  });

  it('accepts the same change made on both sides', () => {
    const both = base.replace('80x5, 80x5', '80x5, 80x5, 80x5');
    expect(merge3(base, both, both)).toBe(both);
  });

  it('returns null when both sides change the same line differently', () => {
    expect(merge3(base, base.replace('80x5, 80x5', '80x5, 80x4'), base.replace('80x5, 80x5', '80x5, 80x3'))).toBeNull();
  });

  it("keeps both when both sides only added lines at the same place, GitHub's first", () => {
    expect(merge3(base, base + '- Row: 60x8\n', base + '- Curl: 12x10\n')).toBe(base + '- Curl: 12x10\n- Row: 60x8\n');
  });

  it('returns null when one side edits a line and the other adds next to it', () => {
    expect(
      merge3(
        base,
        base.replace('80x5, 80x5\n', '80x5, 80x5, 80x4\n'),
        base.replace('80x5, 80x5\n', '80x5, 80x3\n- Curl: 12x10\n'),
      ),
    ).toBeNull();
  });
});
