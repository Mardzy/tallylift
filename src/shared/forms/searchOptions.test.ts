import { describe, expect, it } from 'vitest';
import { searchOptions } from './searchOptions';

const options = Array.from({ length: 120 }, (_, i) => ({
  value: `${i}`,
  label: i % 2 ? `Barbell Row ${i}` : `Curl ${i}`,
}));

describe('searchOptions', () => {
  it('matches every word in any order and any case', () => {
    expect(searchOptions(options, 'row BARBELL', 5).shown.map(o => o.value)).toEqual(['1', '3', '5', '7', '9']);
  });
  it('lists everything for an empty query, up to the limit, and says more are left', () => {
    const r = searchOptions(options, '  ');
    expect(r.shown).toHaveLength(50);
    expect(r.more).toBe(true);
  });
  it('says nothing is left out when the matches fit', () => {
    expect(searchOptions(options, 'curl 118')).toEqual({ shown: [options[118]], more: false });
  });
});
