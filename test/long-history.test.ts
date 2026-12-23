import { describe, expect, it } from 'vitest';
import { makeLongHistory } from '../.storybook/scene/longHistory';

describe('makeLongHistory', () => {
  const history = makeLongHistory();
  it('keeps the sample and adds more months and reviews than one page shows', () => {
    expect(history.files['athletes/sam/log/2026-12-08.md']).toBeTruthy();
    expect(history.months).toBeGreaterThan(9); // three at first, three more twice, then the rest
    expect(history.reviews).toBeGreaterThan(8); // four at first, four more, then the rest
  });
  it('counts what the files hold', () => {
    const logs = Object.keys(history.files).filter(p => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(p));
    expect(new Set(logs.map(p => /(\d{4}-\d{2})-\d{2}\.md$/.exec(p)![1])).size).toBe(history.months);
    expect(Object.keys(history.files).filter(p => p.includes('/reviews/'))).toHaveLength(history.reviews);
  });
  it('names the oldest month as Results draws it', () => {
    expect(history.oldestMonth).toBe('Nov. 2025');
  });
  it('is the same every time', () => {
    expect(makeLongHistory()).toEqual(history);
  });
});
