// Activities in a day's `## Cardio`: what the app writes must read back, and must pass the coach plugin's grammar.
import { describe, expect, test } from 'vitest';
import {
  planOverCardio,
  rememberedActivities,
  activitiesOf,
  addActivityToLog,
  formatActivity,
  parseActivity,
  removeActivityFromLog,
  StaleActivityError,
} from '../lib/cardio.ts';
import { parseLog } from '../lib/parse-log.ts';

import { planNext, startedHistory } from '../lib/active.ts';
import { program } from './plan-helpers.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { coachLogErrors } from './store-helpers.ts';

/** The plugin's CARDIO_RE (scripts/lib/parse-log.mjs, coach plugin as of 2026-12-23), copied; update it when the plugin's changes: what the coach accepts on a cardio line. */
const COACH =
  /^-\s*(.+?)\s+(\d+(?:\.\d+)?)\s*(?:мин|min)(?=[\s,]|$)\s*(?:@(\d{1,2}(?:\.5)?)|Z(\d))?\s*(?:,\s*([\d.]+\s*[a-zа-яё]+))?\s*(?:,\s*(\d{1,2}:\d{2}))?\s*(?:(?:—|--|–)\s*(.*))?$/i;

const day = (body: string, status = 'done', session = 'Push') =>
  `---\ndate: 2026-12-14\nsession: ${session}\nstatus: ${status}\n---\n\n${body}`;

describe('format and parse', () => {
  test.each([
    [{ name: 'Spin', minutes: 45 }, '- Spin 45min'],
    [{ name: 'Spin', minutes: 45, calories: 520 }, '- Spin 45min — 520 kcal'],
    [{ name: 'Hockey', minutes: 60, note: 'good game' }, '- Hockey 60min — good game'],
    [{ name: 'Spin class', minutes: 45, calories: 520, note: 'hard' }, '- Spin class 45min — 520 kcal, hard'],
  ])('%j is written as the coach reads it', (input, line) => {
    expect(formatActivity(input)).toBe(line);
    expect(COACH.test(line)).toBe(true);
    expect(parseActivity(line)).toMatchObject({ name: input.name, minutes: input.minutes });
  });

  test('calories and the note come back apart', () => {
    expect(parseActivity('- Spin 45min — 520 kcal, hard')).toMatchObject({ calories: 520, note: 'hard' });
    expect(parseActivity('- Spin 45min — felt good')).toMatchObject({ calories: null, note: 'felt good' });
  });

  test('a line the coach wrote keeps what the app does not edit', () => {
    const a = parseActivity('- Run 30min Z2, 5km, 08:00 — easy');
    expect(a).toMatchObject({ name: 'Run', minutes: 30, details: 'Z2, 5km, 08:00', note: 'easy', calories: null });
    expect(parseActivity('- Бег 30 мин @6')).toMatchObject({ name: 'Бег', minutes: 30 });
  });

  test('refused: empty name, bad duration, bad calories, a name the coach would misread', () => {
    expect(() => formatActivity({ name: ' ', minutes: 5 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 0 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 2.5 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 5, calories: -1 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 5, calories: 0 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 1e21 })).toThrow();
    expect(() => formatActivity({ name: 'Run', minutes: 5, note: '520 kcal' })).toThrow(/calories field/);
    expect(() => formatActivity({ name: 'Run 5min — hi', minutes: 30 })).toThrow(/cannot be written/);
    expect(() => formatActivity({ name: 'Run', minutes: 5, note: 'a\nb' })).toThrow();
  });
});

describe('add to a day', () => {
  test('a new day is a cardio-only day the coach accepts', () => {
    const out = addActivityToLog(null, '2026-12-14', { name: 'Spin', minutes: 45, calories: 520 });
    expect(out).toBe(
      '---\ndate: 2026-12-14\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Spin 45min — 520 kcal\n',
    );
    expect(coachLogErrors(out)).toEqual([]);
    expect(startedHistory({ '2026-12-14': parseLog(out) })).toEqual([]);
  });

  test('a lifting day keeps everything else byte for byte and stays a session', () => {
    const before = day('## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Notes\nFine.\n');
    const out = addActivityToLog(before, '2026-12-14', { name: 'Hockey', minutes: 60 });
    expect(out).toBe(
      day('## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Cardio\n- Hockey 60min\n\n## Notes\nFine.\n'),
    );
    expect(startedHistory({ '2026-12-14': parseLog(out) })).toHaveLength(1);
  });

  test('a planned day stays planned; a second activity goes on its own line after the first', () => {
    const planned = day('## Plan\n- Squat: 100 x 5\n', 'planned');
    const one = addActivityToLog(planned, '2026-12-14', { name: 'Run', minutes: 20 });
    expect(one).toContain('status: planned');
    const two = addActivityToLog(one, '2026-12-14', { name: 'Spin', minutes: 45 });
    expect(activitiesOf(two).map(a => a.name)).toEqual(['Run', 'Spin']);
  });

  test('an existing Cardio section the coach wrote is extended, blank lines before the next heading kept', () => {
    const before = day('## Actual\n- Squat: 100x5\n\n## Cardio\n- Run 30min Z2, 5km, 08:00\n\n## Notes\nx\n');
    const out = addActivityToLog(before, '2026-12-14', { name: 'Spin', minutes: 45 });
    expect(out).toBe(
      day('## Actual\n- Squat: 100x5\n\n## Cardio\n- Run 30min Z2, 5km, 08:00\n- Spin 45min\n\n## Notes\nx\n'),
    );
  });

  test('CRLF files stay CRLF', () => {
    const out = addActivityToLog(day('## Actual\n- Squat: 100x5\n').replace(/\n/g, '\r\n'), '2026-12-14', {
      name: 'Run',
      minutes: 20,
    });
    expect(out.replace(/\r\n/g, '')).not.toContain('\n');
  });
});

describe('what counts as an activity line (the coach: line.trim().startsWith("- "))', () => {
  test('an indented line counts, a line without a space after the dash does not', () => {
    const md = day('## Cardio\n  - Run 30min\n-Spin 20min\n- Row 10min\n');
    expect(activitiesOf(md).map(a => a.name)).toEqual(['Run', 'Row']);
    expect(removeActivityFromLog(md, 0).removed).toBe('  - Run 30min');
  });

  test('a heading in another case is the same section, and a blank file is a new day', () => {
    const out = addActivityToLog(day('## cardio\n- Run 30min\n'), '2026-12-14', { name: 'Row', minutes: 10 });
    expect(out.match(/^## /gm)).toHaveLength(1);
    expect(addActivityToLog('\n', '2026-12-14', { name: 'Row', minutes: 10 })).toMatch(/^---\ndate: 2026-12-14/);
  });

  test('a Russian heading is extended, and a day without Cardio or Notes gets the section at the end', () => {
    expect(addActivityToLog(day('## Кардио\n- Бег 20 мин\n'), '2026-12-14', { name: 'Row', minutes: 10 })).toBe(
      day('## Кардио\n- Бег 20 мин\n- Row 10min\n'),
    );
    expect(addActivityToLog(day('## Actual\n- Squat: 100x5\n'), '2026-12-14', { name: 'Row', minutes: 10 })).toBe(
      day('## Actual\n- Squat: 100x5\n\n## Cardio\n- Row 10min\n'),
    );
  });
});

describe('undo a delete', () => {
  test('the removed line goes back as the coach wrote it: zone, distance, time, Russian minutes', () => {
    const before = day('## Cardio\n- Run 30min Z2, 5km, 08:00 — easy\n- Бег 20 мин @6\n');
    for (const index of [0, 1]) {
      const { text, removed } = removeActivityFromLog(before, index);
      const back = addActivityToLog(text, '2026-12-14', removed);
      expect(
        activitiesOf(back)
          .map(a => a.details)
          .sort(),
      ).toEqual(
        activitiesOf(before)
          .map(a => a.details)
          .sort(),
      );
      expect(back).toContain(removed);
    }
  });

  test('a line that is not a cardio line is refused', () => {
    expect(() => addActivityToLog(day('## Cardio\n'), '2026-12-14', 'Run 30min')).toThrow();
    expect(() => addActivityToLog(day('## Cardio\n'), '2026-12-14', '- Squat: 100x5')).toThrow();
  });
});

describe('remove from a day', () => {
  test('removes the Nth activity and hands back its line', () => {
    const before = day('## Actual\n- Squat: 100x5\n\n## Cardio\n- Run 30min\n- Spin 45min\n');
    const { text, removed } = removeActivityFromLog(before, 1);
    expect(removed).toBe('- Spin 45min');
    expect(activitiesOf(text).map(a => a.name)).toEqual(['Run']);
  });

  test('the last activity of a cardio-only day leaves nothing logged: planned, never done', () => {
    const { text } = removeActivityFromLog(day('## Cardio\n- Run 30min\n\n## Notes\nCold.\n', 'done', 'Cardio'), 0);
    expect(text).toContain('status: planned');
  });

  test('a bad index is refused', () => {
    expect(() => removeActivityFromLog(day('## Cardio\n- Run 30min\n'), 3)).toThrow();
  });
});

describe('through the store', () => {
  const setup = async (files: Record<string, string> = {}) => {
    const fs = memoryFs({
      '.coach.json': '{"schema":1,"default_athlete":"sam","athletes":{"sam":{"name":"Sam"}}}',
      ...files,
    });
    return { fs, store: createFsStore(fs, {}) };
  };

  test('adds, reads back, and deleting the only activity removes the app-created day', async () => {
    const { fs, store } = await setup();
    await store.appendActivity('sam', '2026-12-14', { name: 'Spin', minutes: 45, calories: 520 });
    const text = await fs.readText('athletes/sam/log/2026-12-14.md');
    expect(activitiesOf(text)).toHaveLength(1);
    const out = await store.removeActivity('sam', '2026-12-14', 0);
    expect(out).toMatchObject({ text: '', removed: '- Spin 45min — 520 kcal' });
    expect(await fs.exists('athletes/sam/log/2026-12-14.md')).toBe(false);
  });

  test('two quick adds both land, an existing lifting day keeps its sets, and one of two can be deleted', async () => {
    const { fs, store } = await setup({
      'athletes/sam/log/2026-12-14.md': day('## Actual\n- Squat: 100x5\n'),
    });
    await Promise.all([
      store.appendActivity('sam', '2026-12-14', { name: 'Run', minutes: 20 }),
      store.appendActivity('sam', '2026-12-14', { name: 'Spin', minutes: 45 }),
    ]);
    const text = await fs.readText('athletes/sam/log/2026-12-14.md');
    expect(activitiesOf(text)).toHaveLength(2);
    expect(text).toContain('- Squat: 100x5');
    const out = await store.removeActivity('sam', '2026-12-14', 0);
    expect(activitiesOf(out.text)).toHaveLength(1);
    expect(await fs.exists('athletes/sam/log/2026-12-14.md')).toBe(true);
  });
});

describe('deleting only the activity that was shown', () => {
  const two = day('## Cardio\n- Run 30min Z2, 5km — easy\n- Spin 45min — 520 kcal\n', 'done', 'Cardio');

  test('the shown activity goes; a different one at that place refuses and writes nothing', async () => {
    const shown = parseActivity('- Spin 45min — 520 kcal')!;
    expect(removeActivityFromLog(two, 1, shown).removed).toBe('- Spin 45min — 520 kcal');
    expect(() => removeActivityFromLog(two, 0, shown)).toThrow(StaleActivityError);
    expect(() => removeActivityFromLog(two, 5, shown)).toThrow(/no activity 6/);
  });

  test('the store refuses a stale delete and the file stays as it was', async () => {
    const fs = memoryFs({
      '.coach.json': '{"schema":1,"default_athlete":"sam","athletes":{"sam":{"name":"Sam"}}}',
      'athletes/sam/log/2026-12-14.md': two,
    });
    const store = createFsStore(fs, {});
    const shown = parseActivity('- Spin 45min — 520 kcal')!;
    await expect(store.removeActivity('sam', '2026-12-14', 0, shown)).rejects.toBeInstanceOf(StaleActivityError);
    expect(await fs.readText('athletes/sam/log/2026-12-14.md')).toBe(two);
    await expect(store.removeActivity('sam', '2026-12-14', 1, shown)).resolves.toMatchObject({
      removed: '- Spin 45min — 520 kcal',
    });
  });
});

describe('a session planned on a day that only has activities', () => {
  const PPL = program(['Push', 'Pull'], ['Push', 'Pull']);
  const morning =
    '---\ndate: 2026-12-14\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min Z2, 5km, 08:00 — easy\n\n## Notes\nCold.\n';

  test('Train still plans the next session on it', () => {
    const logs = { '2026-12-14': parseLog(morning) };
    expect(planNext(logs, PPL, '2026-12-14')?.text).toContain('session: Push');
    // a day with sets, or a plan, still holds it back
    const lifted = parseLog(day('## Actual\n- Squat: 100x5\n'));
    expect(planNext({ '2026-12-14': lifted }, PPL, '2026-12-14')).toBeNull();
  });

  test('the plan goes on the cardio day: planned, cardio and notes kept, the coach reads it, rotation unchanged', async () => {
    const fs = memoryFs({
      '.coach.json': '{"schema":1,"default_athlete":"sam","athletes":{"sam":{"name":"Sam"}}}',
      'athletes/sam/log/2026-12-14.md': morning,
    });
    const store = createFsStore(fs, {});
    const plan = planNext({ '2026-12-14': parseLog(morning) }, PPL, '2026-12-14')!;
    expect(await store.createDay('sam', '2026-12-14', plan.text)).toBe(true);
    const out = await fs.readText('athletes/sam/log/2026-12-14.md');
    expect(out).toContain('session: Push');
    expect(out).toContain('status: planned');
    expect(out).toContain('## Plan');
    expect(out).toContain('- Run 30min Z2, 5km, 08:00 — easy');
    expect(out).toContain('## Notes\nCold.');
    expect(coachLogErrors(out)).toEqual([]);
    expect(startedHistory({ '2026-12-14': parseLog(out) })).toEqual([]);
    // a second create finds a plan and leaves the file alone
    expect(await store.createDay('sam', '2026-12-14', plan.text)).toBe(false);
  });

  test('Log a workout / a different session (replaceDay) does the same, never leaving a done day with a plan', async () => {
    const fs = memoryFs({
      '.coach.json': '{"schema":1,"default_athlete":"sam","athletes":{"sam":{"name":"Sam"}}}',
      'athletes/sam/log/2026-12-14.md': morning,
    });
    const store = createFsStore(fs, {});
    const plan = planNext({ '2026-12-14': parseLog(morning) }, PPL, '2026-12-14')!;
    expect(await store.replaceDay('sam', '2026-12-14', plan.text)).toBe(true);
    const out = await fs.readText('athletes/sam/log/2026-12-14.md');
    expect(out).toContain('status: planned');
    expect(activitiesOf(out)).toHaveLength(1);
  });

  test('everything else on the cardio day stays: extra front matter, other sections, notes', async () => {
    const rich =
      '---\ndate: 2026-12-14\nsession: Cardio\nstatus: done\nsleep: 7\nweight: 82\n---\n\n## Cardio\n- Run 30min\n\n## Other\nkeep me\n\n## Notes\nCold.\n';
    const fs = memoryFs({
      '.coach.json': '{"schema":1,"default_athlete":"sam","athletes":{"sam":{"name":"Sam"}}}',
      'athletes/sam/log/2026-12-14.md': rich,
    });
    const store = createFsStore(fs, {});
    const plan = planNext({ '2026-12-14': parseLog(rich) }, PPL, '2026-12-14')!;
    expect(await store.createDay('sam', '2026-12-14', plan.text)).toBe(true);
    const out = await fs.readText('athletes/sam/log/2026-12-14.md');
    for (const kept of ['sleep: 7', 'weight: 82', '## Other\nkeep me', '## Notes\nCold.', '- Run 30min'])
      expect(out).toContain(kept);
    expect(out).toContain('session: Push');
    expect(out).toContain('status: planned');
    expect(coachLogErrors(out)).toEqual([]);
  });

  test('only the front matter status changes: a note line, a blank line and CRLF stay as written', () => {
    const plan = planNext({ '2026-12-14': parseLog(morning) }, PPL, '2026-12-14')!.text;
    const withNote =
      '---\ndate: 2026-12-14\nsession: Cardio\n---\n\n## Cardio\n- Run 30min\n\n## Notes\nstatus: done\n';
    expect(planOverCardio(withNote, plan)).toContain('## Notes\nstatus: done\n');
    const blank = '---\ndate: 2026-12-14\nsession: Cardio\nstatus: done\n\n---\n\n## Cardio\n- Run 30min\n';
    expect(planOverCardio(blank, plan)).toContain('status: planned\n\n---');
    const crlf = morning.replace(/\n/g, '\r\n');
    const out = planOverCardio(crlf, plan.replace(/\n/g, '\r\n'))!;
    expect(out).toContain('status: planned\r\n');
    expect(out.replace(/\r\n/g, '')).not.toContain('\n');
  });
});

describe('rememberedActivities', () => {
  const log = (cardio: string) => parseLog(day(`## Cardio\n${cardio}\n`, 'done', 'Cardio'));

  test('most recent first, one per name whatever its case, with the last minutes and calories', () => {
    const logs = {
      '2026-12-01': log('- Hockey 60min — 700 kcal\n- Spin 45min — 520 kcal'),
      '2026-12-05': log('- spin 30min'),
      '2026-12-09': log('- Run 20min\n- Hockey 90min — 800 kcal, won'),
    };
    expect(rememberedActivities(logs)).toEqual([
      { name: 'Hockey', minutes: 90, calories: 800 },
      { name: 'Run', minutes: 20, calories: null },
      { name: 'spin', minutes: 30, calories: null },
    ]);
  });

  test('days with no activities and lines the coach would not read add nothing; the list is capped', () => {
    const logs = {
      '2026-12-01': parseLog(day('## Actual\n- Squat: 100x5\n')),
      '2026-12-02': log('- not a cardio line\n- Row 10min'),
      ...Object.fromEntries(
        Array.from({ length: 20 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, log(`- Act${i} 5min`)]),
      ),
    };
    const out = rememberedActivities(logs, 5);
    expect(out).toHaveLength(5);
    expect(out[0]?.name).toBe('Row');
    expect(rememberedActivities({})).toEqual([]);
  });
});
