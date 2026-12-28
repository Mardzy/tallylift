import { describe, expect, it } from 'vitest';
import { editDayPlan } from './plan-edit.ts';
import { parseLog } from './parse-log.ts';
import type { Logs } from './types.ts';

const day = `---
date: 2026-12-11
session: Pull A
status: planned
---

## Plan
- Pulldown: 40 x 8
- Pulldown: 62.5 x 8, 62.5 x 8, 62.5 x AMRAP
- Cable Curl: 15 x 12

## Cardio
- Spin 45min

## Notes
tired
`;
const logs: Logs = {
  '2026-12-04': parseLog('---\ndate: 2026-12-04\nstatus: done\n---\n\n## Actual\n- Row: 50x8, 45x10\n'),
};
const none = new Map<string, string>();
const text = (result: ReturnType<typeof editDayPlan>) => ('text' in result ? result.text : result.refused);

describe('editDayPlan', () => {
  it('swaps every line of the exercise for one, keeping the reps and taking the weights from last time', () => {
    const out = text(editDayPlan(day, { from: 'Pulldown', to: 'Row', logs }, none));
    expect(out).toBe(
      day.replace(
        '- Pulldown: 40 x 8\n- Pulldown: 62.5 x 8, 62.5 x 8, 62.5 x AMRAP',
        '- Row: 50 x 8, 45 x 8, 45 x 8, 45 x AMRAP',
      ),
    );
  });

  it('finds the line written under an alias', () => {
    const aliases = new Map([['pull down', 'Pulldown']]);
    const written = day.replaceAll('- Pulldown:', '- Pull down:');
    expect(text(editDayPlan(written, { from: 'Pulldown', to: 'Row', logs }, aliases))).not.toContain('Pull down');
  });

  it('adds three sets of 8-12 after the plan, leaving the rest as it was', () => {
    const out = text(editDayPlan(day, { from: null, to: 'Row', logs }, none));
    expect(out).toBe(
      day.replace('- Cable Curl: 15 x 12\n', '- Cable Curl: 15 x 12\n- Row: 50 x 8-12, 45 x 8-12, 45 x 8-12\n'),
    );
  });

  it('gives a day with no plan one, and keeps CRLF line endings', () => {
    const bare = '---\r\ndate: 2026-12-11\r\nstatus: done\r\n---\r\n\r\n## Actual\r\n- Cable Curl: 15x12\r\n';
    const out = text(editDayPlan(bare, { from: null, to: 'Row', logs }, none));
    expect(out).toContain('## Plan\r\n- Row: 50 x 8-12, 45 x 8-12, 45 x 8-12\r\n\r\n## Actual');
  });

  it('refuses to swap an exercise with a set, to double an exercise, or to swap one that is not planned', () => {
    const started = `${day}\n## Actual\n- Cable Curl: 15x12\n`;
    expect(editDayPlan(started, { from: 'Cable Curl', to: 'Row', logs }, none)).toEqual({ refused: 'has_sets' });
    expect(editDayPlan(day, { from: 'Pulldown', to: 'Cable Curl', logs }, none)).toEqual({ refused: 'exists' });
    expect(editDayPlan(day, { from: null, to: 'Pulldown', logs }, none)).toEqual({ refused: 'exists' });
    expect(editDayPlan(day, { from: 'Squat', to: 'Row', logs }, none)).toEqual({ refused: 'no_plan' });
  });
});
