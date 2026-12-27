// Every planned set counts, wherever it is written (#909, #912, #916).
import { describe, expect, it } from 'vitest';
import { isComplete } from '../lib/active.ts';
import { firstWithSetsLeft } from '../lib/commands/sets.ts';
import { parseLog } from '../lib/parse-log.ts';
import { buildSession } from '../lib/session.ts';

const day = (plan: string[], actual: string[]) =>
  parseLog(
    `---\ndate: 2026-12-01\nsession: A\nstatus: done\n---\n\n## Plan\n${plan.join('\n')}\n\n## Actual\n${actual.join('\n')}\n`,
  );
const names = { Bench: { name: 'Bench', kit: '', side: '' as const } };
const row = (log: ReturnType<typeof day>) => buildSession({ '2026-12-01': log }, names, '2026-12-01').rows;

describe('planned sets', () => {
  it('shows a target for every planned set, and is not done before the last (#909)', () => {
    const log = day(['- Bench: 40x8, 40x8, 40x8, 40x8'], ['- Bench: 40x8, 40x8, 40x8']);
    expect(row(log)[0]!.goals).toHaveLength(4);
    expect(isComplete(log)).toBe(false);
    expect(firstWithSetsLeft(log)).toBe('Bench');
  });

  it('counts sets written over two Actual lines (#912)', () => {
    const log = day(['- Bench: 40x8, 40x8'], ['- Bench: 40x8 (miss: grip)', '- Bench: 40x8']);
    expect(isComplete(log)).toBe(true);
    expect(firstWithSetsLeft(log)).toBeNull();
  });

  it('adds up the blocks of an exercise planned twice, in one row (#916)', () => {
    const plan = ['- Bench: 20x10, 20x10', '- Bench: 60x5, 60x5, 60x5'];
    const three = day(plan, ['- Bench: 20x10, 20x10, 60x5']);
    expect(row(three)).toHaveLength(1);
    expect(row(three)[0]!.goals.map(g => g.reps)).toEqual(['10', '10', '5', '5', '5']);
    expect(isComplete(three)).toBe(false);
    expect(firstWithSetsLeft(three)).toBe('Bench');
    expect(isComplete(day(plan, ['- Bench: 20x10, 20x10, 60x5, 60x5, 60x5']))).toBe(true);
  });
});
