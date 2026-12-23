// Silo 2: every split the builder offers comes round in the right order, week after week.
import { describe, expect, test } from 'vitest';
import { TEMPLATES, customPlan, examplePlan, planToProgram } from '../lib/templates.ts';
import { noBackToBack, runSessions, runToday } from './plan-helpers.ts';

const repeat = (cycle: string[], n: number) => Array.from({ length: n }, (_, i) => cycle[i % cycle.length]!);

describe('example splits', () => {
  test.each(TEMPLATES.map(t => [t.id, t] as const))(
    '%s rolls round its sessions in order, and with two or more never the same one twice in a row',
    (_, t) => {
      const md = planToProgram(examplePlan(t));
      const seq = runSessions(md, 12);
      expect(seq).toEqual(
        repeat(
          t.sessions.map(s => s.name),
          12,
        ),
      );
      if (t.rotation.length > 1) expect(noBackToBack(seq)).toBe(true); // a one-session split repeats it, as it should
      expect(runToday(md, 8)).toEqual(repeat(t.rotation, 8)); // Train plans the same order as nextUp
    },
  );
});

describe('custom split', () => {
  test('own names, in the order given, however many there are', () => {
    for (const names of [
      ['Only'],
      ['Heavy day', 'Light day', 'Arms'],
      Array.from({ length: 9 }, (_, i) => `Day ${i + 1}`),
    ]) {
      const plan = customPlan(names);
      plan.sessions.forEach(s => s.slots.push({ exercise: 'Leg Press', sets: 3, reps: [8, 12], kg: 60 }));
      expect(runSessions(planToProgram(plan), names.length * 2)).toEqual(repeat(names, names.length * 2));
    }
  });
});
