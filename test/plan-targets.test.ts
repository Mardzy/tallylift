// The targets of a day the app plans (#965): each set from the same set last time, sets and reps from the program.
import { describe, expect, test } from 'vitest';
import { planText } from '../lib/active.ts';
import { parseLog } from '../lib/parse-log.ts';
import type { ProgramSession } from '../lib/program.ts';

const session = (sets: string): ProgramSession => ({
  name: 'Pull A',
  description: '',
  extra: '',
  sections: [{ name: '', slots: [{ exercise: 'Curl', sets, rpe: '', notes: '' }] }],
});
const logged = (actual: string) => parseLog(`## Actual\n${actual}\n`);
const plan = (sets: string, logs: Parameters<typeof planText>[1]) =>
  parseLog(planText(session(sets), logs, '2026-12-20')).plan[0]!.sets.map(s => s.load);
const line = (sets: string, logs: Parameters<typeof planText>[1]) =>
  planText(session(sets), logs, '2026-12-20').split('## Plan\n')[1]!.trim();

describe('planText targets', () => {
  test('a bodyweight exercise never logged is planned as bodyweight (#990)', () => {
    for (const exercise of ['Plank', 'Chin-Up']) {
      const s = session('1 x 8');
      s.sections[0]!.slots[0]!.exercise = exercise;
      expect(planText(s, {}, '2026-12-20')).toContain(`- ${exercise}: BW x 8`);
    }
  });

  test('a back-off set keeps its own weight', () => {
    const logs = { '2026-12-10': logged('- Curl: 40x8, 30x10, 30x4') };
    expect(plan('3 x 6-10', logs)).toEqual(['40', '30', '30']);
  });

  test('a set not done last time takes the last day that had it, else the set before', () => {
    const logs = { '2026-12-01': logged('- Curl: 40x8, 30x10'), '2026-12-10': logged('- Curl: 45x6') };
    expect(plan('3 x 6-10', logs)).toEqual(['45', '30', '30']);
  });

  test('reads sets logged over several lines', () => {
    expect(plan('2 x 8', { '2026-12-10': logged('- Curl: 40x8\n- Curl: 30x9') })).toEqual(['40', '30']);
  });

  test("plans the sets and reps of a coach plugin's cell", () => {
    const logs = { '2026-12-10': logged('- Curl: 12.5x11, 10x9') };
    expect(line('2 sets: top x 6–10; back-off x 6–10', logs)).toBe('- Curl: 12.5 x 6-10, 10 x 6-10');
  });
});
