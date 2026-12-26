import { describe, expect, it } from 'vitest';
import exercises from '../../exercises.json';
import { sampleFiles } from '../../src/data/sample';
import { createFsStore } from '../store/fs-store';
import { memoryFs } from '../store/memory-fs';
import type { ExerciseNames } from '../types';
import { pullPlanForward } from './early-plan';

const TODAY = '2026-12-15';
const path = (date: string) => `athletes/sam/log/${date}.md`;
const plan = (date: string, session: string, extra = '') =>
  `---\ndate: ${date}\nsession: ${session}\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 15 x 8\n${extra}`;
const RUN = `---\ndate: ${TODAY}\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min\n`;

/** The sample folder with no day near `TODAY`, plus `days`. */
async function run(days: Record<string, string>, session = 'Push A') {
  const fs = memoryFs({ ...sampleFiles });
  for (const [date, text] of Object.entries(days)) await fs.writeText(path(date), text);
  const store = createFsStore(fs, exercises as ExerciseNames);
  const from = await pullPlanForward(store, 'sam', session, TODAY);
  const read = async (date: string) => ((await fs.exists(path(date))) ? fs.readText(path(date)) : null);
  return { from, read };
}

describe('pullPlanForward (#878)', () => {
  it('moves the nearest plan for the session to today and leaves later plans on their dates', async () => {
    const later = plan('2026-12-18', 'Push A');
    const { from, read } = await run({ '2026-12-16': plan('2026-12-16', 'push a'), '2026-12-18': later });
    expect(from).toBe('2026-12-16');
    expect(await read(TODAY)).toBe(plan(TODAY, 'push a'));
    expect(await read('2026-12-16')).toBeNull();
    expect(await read('2026-12-18')).toBe(later);
  });

  it('keeps an activity already on today', async () => {
    const { from, read } = await run({ '2026-12-16': plan('2026-12-16', 'Push A'), [TODAY]: RUN });
    expect(from).toBe('2026-12-16');
    expect(await read(TODAY)).toContain('session: Push A\nstatus: planned');
    expect(await read(TODAY)).toContain('## Plan\n- Cable Curl');
    expect(await read(TODAY)).toContain('- Run 30min');
  });

  it('keeps everything in both files when today has an activity', async () => {
    const ahead =
      '---\ndate: 2026-12-16\nsession: Push A\nstatus: planned\nweek: 3\nfeel: -\n---\n\nDeload week.\n\n' +
      '## Plan\n- Cable Curl: 15 x 8\n\n## Warmup\n- Bike 5 minutes\n\n## Actual\n- Cable Curl:\n';
    const today = RUN.replace('status: done', 'status: done\nfeel: good\nduration_min: 30') + '\n## Sleep\n- 8h\n';
    const { read } = await run({ '2026-12-16': ahead, [TODAY]: today });
    expect(await read(TODAY)).toBe(
      '---\ndate: 2026-12-15\nsession: Push A\nstatus: planned\nweek: 3\nfeel: good\nduration_min: 30\n---\n\n' +
        'Deload week.\n\n## Plan\n- Cable Curl: 15 x 8\n\n## Warmup\n- Bike 5 minutes\n\n## Actual\n- Cable Curl:\n\n' +
        '## Cardio\n- Run 30min\n\n## Sleep\n- 8h\n',
    );
  });

  it.each([
    ['nothing is planned ahead', {}],
    ['the nearest plan is another session', { '2026-12-16': plan('2026-12-16', 'Pull A') }],
    [
      'only a later plan matches',
      { '2026-12-16': plan('2026-12-16', 'Pull A'), '2026-12-18': plan('2026-12-18', 'Push A') },
    ],
    ['today already has a plan', { [TODAY]: plan(TODAY, 'Pull A'), '2026-12-16': plan('2026-12-16', 'Push A') }],
    ['the plan has cardio on it', { '2026-12-16': plan('2026-12-16', 'Push A', '\n## Cardio\n- Run 30min\n') }],
    ['the plan has notes on it', { '2026-12-16': plan('2026-12-16', 'Push A', '\n## Notes\n- Deload\n') }],
  ] as [string, Record<string, string>][])('writes nothing when %s', async (_, days) => {
    const { from, read } = await run(days);
    expect(from).toBeNull();
    for (const [date, text] of Object.entries(days)) expect(await read(date)).toBe(text);
  });
});
