import { describe, expect, it } from 'vitest';
import { freshDraft } from '../../../shared/onboarding';
import {
  canGoNext,
  choose,
  invalidNames,
  move,
  renameAt,
  repeatedNames,
  resizeNames,
  startOptions,
} from './builderSteps';

describe('choose', () => {
  it('own goes on to the session names', () => {
    expect(choose(freshDraft(), 'own')).toMatchObject({ from: 'own', step: 'sessions', plan: null });
  });
  it('full body skips the names and opens the edit step with a plan', () => {
    const d = choose(freshDraft(), 'full-body');
    expect(d.step).toBe('edit');
    expect(d.plan?.sessions.length).toBeGreaterThan(0);
  });
});

describe('move', () => {
  it('goes forward and back along the steps of the choice', () => {
    const own = choose(freshDraft(), 'own');
    expect(move(own, 1).step).toBe('edit');
    expect(move(move(own, 1), -1).step).toBe('sessions');
    expect(move(own, -1).step).toBe('start');
  });
  it('builds the plan from the names when the edit step opens', () => {
    const own = { ...choose(freshDraft(), 'own'), customNames: ['A', 'B'] };
    expect(move(own, 1).plan?.sessions.map(s => s.name)).toEqual(['A', 'B']);
  });
  it('stays at the ends', () => {
    expect(move(freshDraft(), -1)).toEqual(freshDraft());
    const check = { ...choose(freshDraft(), 'own'), step: 'check' as const };
    expect(move(check, 1)).toBe(check);
  });
});

describe('session names', () => {
  it('keeps names and numbers the new ones', () => {
    expect(resizeNames(['A', 'B'], 3)).toEqual(['A', 'B', 'Session 3']);
    expect(resizeNames(['A', 'B'], 1)).toEqual(['A']);
  });
  it('renames one', () => {
    expect(renameAt(['A', 'B'], 1, 'Push')).toEqual(['A', 'Push']);
  });
});

describe('canGoNext', () => {
  it('waits for a choice', () => {
    expect(canGoNext(freshDraft())).toBe(false);
    expect(canGoNext(choose(freshDraft(), 'own'))).toBe(true);
  });
  it('waits on the edit step while the plan has a problem', () => {
    const d = choose(freshDraft(), 'full-body');
    expect(canGoNext(d)).toBe(true);
    const broken = { ...d, plan: { ...d.plan!, rotation: [] } };
    expect(canGoNext(broken)).toBe(false);
  });
});

describe('startOptions', () => {
  it('offers your own and full body', () => {
    expect(startOptions(null).map(o => o.value)).toEqual(['own', 'full-body']);
  });
  it('adds the example picked on Popular splits', () => {
    const options = startOptions('ppl');
    expect(options.map(o => o.value)).toEqual(['own', 'full-body', 'ppl']);
    expect(options[2]?.label).toMatch(/^Selected: /);
  });
});

describe('repeated session names (#759)', () => {
  it('flags a later name that matches an earlier one, ignoring case', () => {
    expect(repeatedNames(['Push', 'push', 'Legs'])).toEqual([1]);
    expect(repeatedNames(['Push', 'Pull', 'Legs'])).toEqual([]);
  });
  it('counts a blank name as its numbered placeholder', () => {
    expect(repeatedNames(['Session 2', ' '])).toEqual([1]);
  });
  it('blocks Next on the sessions step until the names differ', () => {
    const own = { ...choose(freshDraft(), 'own'), customNames: ['Push', 'push', 'Legs'] };
    expect(canGoNext(own)).toBe(false);
    expect(canGoNext({ ...own, customNames: ['Push', 'Pull', 'Legs'] })).toBe(true);
  });
});

describe('session names with forbidden characters (#825)', () => {
  it('flags names holding | # → or a line break', () => {
    expect(invalidNames(['Push/Pull #1 %20', 'Pull', 'a|b', 'c→d', 'e\nf'])).toEqual([0, 2, 3, 4]);
    expect(invalidNames(['Push', 'Pull'])).toEqual([]);
  });
  it('blocks Next on the sessions step', () => {
    const own = { ...choose(freshDraft(), 'own'), customNames: ['Push #1', 'Pull', 'Legs'] };
    expect(canGoNext(own)).toBe(false);
    expect(canGoNext({ ...own, customNames: ['Push', 'Pull', 'Legs'] })).toBe(true);
  });
});
