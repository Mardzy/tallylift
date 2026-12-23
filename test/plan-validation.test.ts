// Silo 2: the wizard's plan checks before a split is written.
import { describe, expect, test } from 'vitest';
import { customPlan, examplePlan, TEMPLATES, validatePlan, type Plan } from '../lib/templates.ts';

const filled = (names: string[]): Plan => {
  const plan = customPlan(names);
  plan.sessions.forEach(s => s.slots.push({ exercise: 'Leg Press', sets: 3, reps: [8, 12], kg: 60 }));
  return plan;
};

describe('validatePlan', () => {
  test('every sample split is valid as built', () => {
    for (const t of TEMPLATES) expect(validatePlan(examplePlan(t)), t.id).toEqual([]);
  });

  test('session-name-missing, reported once however many sessions have a blank name', () => {
    const plan = filled(['A', 'B']);
    plan.sessions.forEach(s => (s.name = '  '));
    plan.rotation = ['A'];
    expect(validatePlan(plan).filter(i => i.code === 'session-name-missing')).toEqual([
      { code: 'session-name-missing', params: {} },
    ]);
  });

  test('session-name-invalid for the characters program.md uses for structure', () => {
    for (const bad of ['A|B', '#1', 'A → B', 'A\nB']) {
      expect(validatePlan(filled([bad])), bad).toEqual([{ code: 'session-name-invalid', params: { name: bad } }]);
    }
  });

  test('session-name-duplicate matches regardless of case and surrounding spaces', () => {
    const plan = filled(['Push', 'Pull']);
    plan.sessions[1]!.name = ' push ';
    expect(validatePlan(plan)).toContainEqual({ code: 'session-name-duplicate', params: { name: 'push' } });
  });

  test('a session listed twice in the rotation is fine', () => {
    const plan = filled(['Push', 'Pull']);
    plan.rotation = ['Push', 'Pull', 'Push'];
    expect(validatePlan(plan)).toEqual([]);
  });

  test("session-empty carries the session's name", () => {
    expect(validatePlan(customPlan(['Day 1']))).toEqual([{ code: 'session-empty', params: { name: 'Day 1' } }]);
  });

  test('session-empty carries an empty name for an unnamed session', () => {
    const plan = customPlan(['Day 1']);
    plan.sessions[0]!.name = '';
    expect(validatePlan(plan)).toContainEqual({ code: 'session-empty', params: { name: '' } });
  });

  test('slot-exercise-missing', () => {
    const plan = filled(['Push']);
    plan.sessions[0]!.slots.push({ exercise: ' ', sets: 3, reps: [8, 12], kg: 20 });
    expect(validatePlan(plan)).toEqual([{ code: 'slot-exercise-missing', params: { name: 'Push' } }]);
  });

  test('sets-out-of-range for 0, 11 and a fraction', () => {
    for (const sets of [0, 11, 2.5]) {
      const plan = filled(['Push']);
      plan.sessions[0]!.slots[0]!.sets = sets;
      expect(validatePlan(plan), String(sets)).toEqual([{ code: 'sets-out-of-range', params: { name: 'Push' } }]);
    }
  });

  test('rotation-empty for a plan with no sessions', () => {
    expect(validatePlan({ name: 'X', description: '', rotation: [], sessions: [] })).toEqual([
      { code: 'rotation-empty', params: {} },
    ]);
  });

  test('rotation-unknown-session for an entry with no session behind it', () => {
    const plan = filled(['Push', 'Pull']);
    plan.rotation = ['Push', 'Legs'];
    expect(validatePlan(plan)).toEqual([{ code: 'rotation-unknown-session', params: {} }]);
  });

  test('the same issue is reported once', () => {
    const plan = filled(['Push']);
    plan.sessions[0]!.slots.push(
      { exercise: 'Leg Press', sets: 0, reps: [8, 12], kg: 20 },
      { exercise: 'Leg Press', sets: 11, reps: [8, 12], kg: 20 },
    );
    expect(validatePlan(plan)).toEqual([{ code: 'sets-out-of-range', params: { name: 'Push' } }]);
  });
});

describe('a whole plan', () => {
  test('reports each empty session as its own issue', () => {
    expect(validatePlan(customPlan(['Day 1', 'Day 2']))).toEqual([
      { code: 'session-empty', params: { name: 'Day 1' } },
      { code: 'session-empty', params: { name: 'Day 2' } },
    ]);
  });
});
