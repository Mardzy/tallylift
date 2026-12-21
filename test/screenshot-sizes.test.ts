import { describe, expect, it } from 'vitest';
import { SIZES } from '../e2e/visual/sizes.ts';
import { errorMessage, pickSizes, summaryTable } from '../scripts/screenshot-sizes.ts';

const ALL = Object.keys(SIZES);

describe('pickSizes', () => {
  it('`all` returns every size from SIZES', () => {
    expect(pickSizes('all', ALL)).toEqual({ sizes: ALL });
    expect(ALL).toContain('phone');
  });

  it('an empty list means all', () => {
    expect(pickSizes('', ALL)).toEqual({ sizes: ALL });
  });

  it('returns a subset in the order given, splitting on any whitespace', () => {
    expect(pickSizes('laptop  phone\ttablet', ALL)).toEqual({ sizes: ['laptop', 'phone', 'tablet'] });
  });

  it('reports the first unknown size', () => {
    expect(pickSizes('phone watch fridge', ALL)).toEqual({ error: 'unknown-size', size: 'watch' });
  });

  it('does not take `all` as one name among others', () => {
    expect(pickSizes('phone all', ALL)).toEqual({ error: 'unknown-size', size: 'all' });
  });

  it('refuses fresh together with screens, before looking at the sizes', () => {
    expect(pickSizes('watch', ALL, { fresh: true, screens: '@train' })).toEqual({ error: 'fresh-with-screens' });
  });

  it('allows fresh alone, and screens alone', () => {
    expect(pickSizes('phone', ALL, { fresh: true, screens: '' })).toEqual({ sizes: ['phone'] });
    expect(pickSizes('phone', ALL, { fresh: false, screens: '@train' })).toEqual({ sizes: ['phone'] });
  });
});

describe('errorMessage', () => {
  it('words each error as the workflow always did', () => {
    expect(errorMessage({ error: 'fresh-with-screens' }, ALL)).toBe(
      '::error::"fresh" remakes every screen of a size: leave "screens" empty, or untick "fresh".',
    );
    expect(errorMessage({ error: 'unknown-size', size: 'watch' }, ALL)).toBe(
      `::error::Unknown size "watch". Sizes: ${ALL.join(' ')}`,
    );
  });
});

describe('summaryTable', () => {
  const base = 'e2e/visual/__screenshots__';

  it('counts added, changed and removed per size', () => {
    const table = summaryTable(['phone', 'laptop'], {
      phone: [
        `A\t${base}/phone/new.png`,
        `M\t${base}/phone/a.png`,
        `M\t${base}/phone/b.png`,
        `D\t${base}/phone/old.png`,
        '',
      ].join('\n'),
      laptop: `M\t${base}/laptop/a.png\n`,
    });
    expect(table).toBe(
      [
        '| Size | Added | Changed | Removed |',
        '|---|---|---|---|',
        '| phone | 1 | 2 | 1 |',
        '| laptop | 0 | 1 | 0 |',
      ].join('\n'),
    );
  });

  it('shows zeros for a size with no output', () => {
    expect(summaryTable(['wide'], { wide: '' }).split('\n').at(-1)).toBe('| wide | 0 | 0 | 0 |');
    expect(summaryTable(['wide'], {}).split('\n').at(-1)).toBe('| wide | 0 | 0 | 0 |');
  });
});
