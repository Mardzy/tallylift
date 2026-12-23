// Activities in a day's `## Cardio`: what the app writes must read back, and must pass the coach plugin's grammar.
import { describe, expect, test } from 'vitest';
import { activitiesOf, addActivityToLog, formatActivity, parseActivity, removeActivityFromLog } from '../lib/cardio.ts';
import { parseLog } from '../lib/parse-log.ts';
import { startedHistory } from '../lib/active.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { coachLogErrors } from './store-helpers.ts';

/** The plugin's CARDIO_RE (scripts/lib/parse-log.mjs), copied: what the coach accepts on a cardio line. */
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
});
