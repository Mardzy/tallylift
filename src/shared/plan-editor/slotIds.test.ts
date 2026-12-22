import { describe, expect, it } from 'vitest';
import { freshIds, withAdded } from './slotIds';

describe('freshIds', () => {
  it('numbers the slots from 0, or from where the last ones stopped', () => {
    expect(freshIds(3)).toEqual({ ids: [0, 1, 2], next: 3 });
    expect(freshIds(2, 7)).toEqual({ ids: [7, 8], next: 9 });
  });
});

describe('withAdded', () => {
  it('adds a new id at the end and never reuses one', () => {
    expect(withAdded({ ids: [1, 0], next: 2 })).toEqual({ ids: [1, 0, 2], next: 3 });
  });
});
