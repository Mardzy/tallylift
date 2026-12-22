// The pure helpers of the split builder's draft: which steps a choice has, and when the sessions are built.
import { describe, expect, it } from 'vitest';
import { freshDraft, stepNumber, stepsFor, withPlan } from './draft';

describe('draft steps', () => {
  it('asks for session names only when building your own', () => {
    expect(stepsFor('own')).toEqual(['start', 'sessions', 'edit', 'check']);
    expect(stepsFor(null)).toEqual(['start', 'sessions', 'edit', 'check']);
    expect(stepsFor('full-body')).toEqual(['start', 'edit', 'check']);
  });

  it('numbers the step out of the steps for the choice', () => {
    expect(stepNumber({ ...freshDraft(), from: 'ppl', step: 'edit' })).toEqual({ n: 2, of: 3 });
    expect(stepNumber({ ...freshDraft(), from: 'own', step: 'edit' })).toEqual({ n: 3, of: 4 });
  });

  it('keeps edits while the choices stay the same, and rebuilds when they change', () => {
    const built = withPlan({ ...freshDraft(), from: 'own', customNames: ['A', 'B'] });
    expect(built.plan?.sessions.map(s => s.name)).toEqual(['A', 'B']);
    const edited = { ...built, plan: { ...built.plan!, name: 'Mine' } };
    expect(withPlan(edited).plan?.name).toBe('Mine');
    expect(withPlan({ ...edited, customNames: ['A', 'C'] }).plan?.sessions.map(s => s.name)).toEqual(['A', 'C']);
  });

  it('blank names fall back to Session n', () => {
    const built = withPlan({ ...freshDraft(), from: 'own', customNames: ['  ', 'B'] });
    expect(built.plan?.sessions.map(s => s.name)).toEqual(['Session 1', 'B']);
  });
});
