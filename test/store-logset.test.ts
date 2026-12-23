// Edge cases from the review of the data silo: status, RPE spellings, line endings, decimals.
import { describe, expect, test } from 'vitest';
import { addSetToLog, setAt, swapPlan, updateSetInLog } from '../lib/log-set.ts';
import { parseAliases } from '../lib/parse-log.ts';
import { buildSession } from '../lib/session.ts';
import { createFsStore, StaleLogError } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import type { ExerciseNames } from '../lib/types.ts';
import { coachLogErrors, storeOver } from './store-helpers.ts';

const at = { date: '2026-12-14', exercise: 'Squat' };
const day = (status: string, body: string) => `---\ndate: 2026-12-14\nsession: Legs\nstatus: ${status}\n---\n\n${body}`;

describe('status follows what is logged', () => {
  test('a skipped day (quoted or not) becomes done once a set is logged', () => {
    expect(addSetToLog(day('skipped', '## Actual\n'), { ...at, load: '100', reps: '5' })).toContain('status: done');
    expect(addSetToLog(day('"planned"', '## Plan\n- Squat: 100 x 5\n'), { ...at, load: '100', reps: '5' })).toContain(
      'status: done\n',
    );
  });

  test('deleting the only set of a day without a plan: planned, never done with nothing logged', () => {
    const out = updateSetInLog(
      day('done', '## Actual\n- Squat: 100x5\n\n## Notes\nKnee felt fine.\n'),
      'Squat',
      0,
      null,
    );
    expect(out).toBe(day('planned', '## Actual\n\n## Notes\nKnee felt fine.\n'));
    expect(coachLogErrors(out)).toEqual([]);
  });

  test('a day with cardio stays done when its last set is deleted', () => {
    const md = day('done', '## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Cardio\n- Bike: 20 min Z2\n');
    const out = updateSetInLog(md, 'Squat', 0, null);
    expect(out).toContain('status: done');
    expect(coachLogErrors(out)).toEqual([]);
  });

  test('through the store: a day the app created is removed when its only set is deleted', async () => {
    const { fs, store } = storeOver({});
    await store.appendSet('alex', '2026-12-14', 'Squat', '100', '5');
    expect(await store.updateSet('alex', '2026-12-14', 'Squat', 0, null, { load: '100', reps: '5' })).toBe('');
    expect(fs.files).toEqual({});
  });
});

describe('RPE', () => {
  test('every spelling the coach accepts is kept on untouched sets', () => {
    for (const rpe of ['@8', ' @8', ' @ 8', '@ 8.5']) {
      const md = `## Actual\n- Squat: 100x5x3${rpe}, 110x2${rpe}\n`;
      const out = updateSetInLog(md, 'Squat', 0, { load: '102.5', reps: '5' });
      const kept = rpe.includes('8.5') ? '@8.5' : '@8';
      expect(out, rpe).toBe(`## Actual\n- Squat: 102.5x5, 100x5 ${kept}, 100x5 ${kept}, 110x2${rpe}\n`);
    }
  });

  test('a changed set drops its RPE; an unchanged save keeps the line as written', () => {
    expect(updateSetInLog('## Actual\n- Squat: 100x5@8\n', 'Squat', 0, { load: '105', reps: '3' })).toBe(
      '## Actual\n- Squat: 105x3\n',
    );
    expect(updateSetInLog('## Actual\n- Squat: 100x5 @ 8\n', 'Squat', 0, { load: '100', reps: '5' })).toBe(
      '## Actual\n- Squat: 100x5 @ 8\n',
    );
  });
});

describe('line endings and decimals', () => {
  const crlf = day('planned', '## Plan\n- Squat: 100 x 5\n\n## Actual\n- Squat: 100x5\n\n## Notes\nok\n').replace(
    /\n/g,
    '\r\n',
  );

  test('a CRLF file stays CRLF and only the touched lines change', () => {
    const added = addSetToLog(crlf, { ...at, load: '100', reps: '4' });
    expect(added).toBe(
      crlf.replace('status: planned', 'status: done').replace('- Squat: 100x5\r\n', '- Squat: 100x5, 100x4\r\n'),
    );
    expect(updateSetInLog(added, 'Squat', 1, { load: '95', reps: '5' })).toBe(added.replace('100x4', '95x5'));
    expect(
      addSetToLog(crlf.replace(/## Actual\r\n- Squat: 100x5\r\n\r\n/, ''), { ...at, load: '100', reps: '5' })
        .split('\r\n')
        .join(''),
    ).not.toContain('\n');
  });

  test('a comma decimal from the phone keyboard is written with a point', () => {
    expect(addSetToLog('## Actual\n', { ...at, load: '62,5', reps: '8' })).toBe('## Actual\n- Squat: 62.5x8\n');
    expect(updateSetInLog('## Actual\n- Squat: 60x8\n', 'Squat', 0, { load: '62,5', reps: '8' })).toBe(
      '## Actual\n- Squat: 62.5x8\n',
    );
  });
});

describe('putting another session on a day keeps what is already there', () => {
  const plan = '---\ndate: 2026-12-14\nsession: Pull\nstatus: planned\n---\n\n## Plan\n- Pull-Up: BW x 6-10\n';

  test('cardio, notes and extra front matter survive; only session and Plan change', () => {
    const md =
      '---\ndate: 2026-12-14\nsession: Legs\nstatus: done\nfeel: 4\n---\n\n## Plan\n- Squat: 100 x 5 — coach: depth first\n\n## Cardio\n- Spin 30 min @6\n\n## Notes\nKnee felt fine.\n';
    const out = swapPlan(md, plan);
    expect(out).toBe(
      '---\ndate: 2026-12-14\nsession: Pull\nstatus: done\nfeel: 4\n---\n\n## Plan\n- Pull-Up: BW x 6-10\n\n## Cardio\n- Spin 30 min @6\n\n## Notes\nKnee felt fine.\n',
    );
    expect(coachLogErrors(out)).toEqual([]);
  });

  test('a cardio-only day with no Plan gets one before its other sections', () => {
    const md = '---\ndate: 2026-12-14\nsession: Rest\nstatus: done\n---\n\n## Cardio\n- Hockey 60 min @8\n';
    expect(swapPlan(md, plan)).toBe(
      '---\ndate: 2026-12-14\nsession: Pull\nstatus: done\n---\n\n## Plan\n- Pull-Up: BW x 6-10\n\n## Cardio\n- Hockey 60 min @8\n',
    );
  });

  test('CRLF files stay CRLF', () => {
    const md =
      '---\r\ndate: 2026-12-14\r\nsession: Legs\r\nstatus: planned\r\n---\r\n\r\n## Plan\r\n- Squat: 100 x 5\r\n\r\n## Notes\r\nx\r\n';
    expect(swapPlan(md, plan)).toBe(
      '---\r\ndate: 2026-12-14\r\nsession: Pull\r\nstatus: planned\r\n---\r\n\r\n## Plan\r\n- Pull-Up: BW x 6-10\r\n\r\n## Notes\r\nx\r\n',
    );
  });

  test('through the store: replaceDay keeps the cardio, and still refuses a day with sets', async () => {
    const cardio = '---\ndate: 2026-12-14\nsession: Rest\nstatus: done\n---\n\n## Cardio\n- Spin 30 min @6\n';
    const { fs, store } = storeOver({ 'athletes/alex/log/2026-12-14.md': cardio });
    expect(await store.replaceDay('alex', '2026-12-14', plan)).toBe(true);
    const out = await fs.readText('athletes/alex/log/2026-12-14.md');
    expect(out).toContain('- Spin 30 min @6');
    expect(out).toContain('session: Pull');
    await store.appendSet('alex', '2026-12-14', 'Pull-Up', 'BW', '8');
    expect(await store.replaceDay('alex', '2026-12-14', plan.replace('Pull', 'Push'))).toBe(false);
  });
});

// #36 and #37: the page's set numbers (the session's `did`), setAt and updateSetInLog must agree, or an edit
// checked against the shown set lands on another set or is refused for good.
describe('editing a set the page shows', () => {
  const NAMES: ExerciseNames = { 'Bench Press': { name: 'Bench press', kit: '', side: '' } };
  const PATH = 'athletes/alex/log/2026-12-14.md';
  const open = (actual: string, files: Record<string, string> = {}) => {
    const mem = memoryFs({
      '.coach.json': '{"default_athlete":"alex"}',
      [PATH]: day('done', `## Plan\n- Bench Press: 60 x 8, 60 x 8\n\n## Actual\n${actual}`),
      ...files,
    });
    return { mem, store: createFsStore(mem, NAMES) };
  };
  const did = async (store: ReturnType<typeof open>['store']) =>
    buildSession(await store.readLogs('alex'), NAMES, '2026-12-14').rows[0]?.did;

  describe('a line with a miss marker (#36)', () => {
    const actual = '- Bench Press: 60x8, 60x8 (miss: 3rd at 60x5)\n- Bench Press: 70x3\n';

    test('the marker holds no set: the page, setAt and updateSetInLog count the same sets', async () => {
      const { store } = open(actual);
      expect(await did(store)).toEqual(['60 × 8', '60 × 8', '70 × 3']);
      const md = `## Actual\n${actual}`;
      expect(setAt(md, 'Bench Press', 2)).toEqual({ load: '70', reps: '3' });
      expect(setAt(md, 'Bench Press', 3)).toBeNull();
      expect(updateSetInLog(md, 'Bench Press', 2, { load: '61', reps: '1' })).toBe(
        '## Actual\n- Bench Press: 60x8, 60x8 (miss: 3rd at 60x5)\n- Bench Press: 61x1\n',
      );
    });

    test("the issue's repro: an edit checked against 60×5 changes nothing and is refused", async () => {
      const { mem, store } = open(actual);
      const before = mem.files[PATH];
      await expect(
        store.updateSet('alex', '2026-12-14', 'Bench Press', 2, { load: '61', reps: '1' }, { load: '60', reps: '5' }),
      ).rejects.toBeInstanceOf(StaleLogError);
      expect(mem.files[PATH]).toBe(before);
    });

    test('every shown set on such a line edits and deletes that set', async () => {
      for (const [index, edited, deleted] of [
        [
          0,
          '- Bench Press: 61x1, 60x8 (miss: 3rd at 60x5)\n- Bench Press: 70x3\n',
          '- Bench Press: 60x8 (miss: 3rd at 60x5)\n- Bench Press: 70x3\n',
        ],
        [
          1,
          '- Bench Press: 60x8, 61x1 (miss: 3rd at 60x5)\n- Bench Press: 70x3\n',
          '- Bench Press: 60x8 (miss: 3rd at 60x5)\n- Bench Press: 70x3\n',
        ],
        [
          2,
          '- Bench Press: 60x8, 60x8 (miss: 3rd at 60x5)\n- Bench Press: 61x1\n',
          '- Bench Press: 60x8, 60x8 (miss: 3rd at 60x5)\n',
        ],
      ] as const) {
        const shown = (await did(open(actual).store))![index]!.split(' × ');
        const expected = { load: shown[0]!, reps: shown[1]! };
        const a = open(actual);
        expect(
          await a.store.updateSet('alex', '2026-12-14', 'Bench Press', index, { load: '61', reps: '1' }, expected),
        ).toContain(`## Actual\n${edited}`);
        const b = open(actual);
        expect(await b.store.updateSet('alex', '2026-12-14', 'Bench Press', index, null, expected)).toContain(
          `## Actual\n${deleted}`,
        );
      }
    });

    test('a Cyrillic срыв marker is skipped too', () => {
      expect(setAt('## Actual\n- Жим: 60x8 (срыв: 60x5)\n- Жим: 70x3\n', 'Жим', 1)).toEqual({ load: '70', reps: '3' });
    });

    test('a dash inside the marker starts no note: its set is not counted, and an edit keeps the line valid', async () => {
      const line = '- Bench Press: 60x8 (miss: 60x5 - grinder)\n';
      const { store } = open(line);
      expect(await did(store)).toEqual(['60 × 8']);
      const md = day('done', `## Actual\n${line}`);
      expect(setAt(md, 'Bench Press', 1)).toBeNull();
      const out = updateSetInLog(md, 'Bench Press', 0, { load: '61', reps: '1' });
      expect(out).toContain('- Bench Press: 61x1 (miss: 60x5 - grinder)\n');
      expect(coachLogErrors(out)).toEqual([]);
      expect(
        updateSetInLog(
          day('done', '## Actual\n- Bench Press: 60x8, 60x8 (miss: 60x5 - grinder) — felt slow\n'),
          'Bench Press',
          1,
          null,
        ),
      ).toContain('- Bench Press: 60x8 (miss: 60x5 - grinder) — felt slow\n');
    });
  });

  describe('sets written under an alias (#37)', () => {
    const actual = '- Жим: 60x8, 60x7\n- Bench Press: 60x6\n';
    const md = `## Actual\n${actual}`;
    const exercisesMd = '| Exercise | Aliases | Equipment |\n|---|---|---|\n| Bench Press | Жим; bench | barbell |\n';

    test("the issue's repro: set 1 is shown, edited and deleted where the coach wrote it", async () => {
      const { store } = open(actual, { 'exercises.md': exercisesMd });
      expect(await did(store)).toEqual(['60 × 8', '60 × 7', '60 × 6']);
      const out = await store.updateSet(
        'alex',
        '2026-12-14',
        'Bench Press',
        0,
        { load: '62.5', reps: '8' },
        { load: '60', reps: '8' },
      );
      expect(out).toContain('## Actual\n- Жим: 62.5x8, 60x7\n- Bench Press: 60x6\n');
      const del = await store.updateSet('alex', '2026-12-14', 'Bench Press', 1, null, { load: '60', reps: '7' });
      expect(del).toContain('## Actual\n- Жим: 62.5x8\n- Bench Press: 60x6\n');
      const last = await store.updateSet(
        'alex',
        '2026-12-14',
        'Bench Press',
        1,
        { load: '60', reps: '7' },
        { load: '60', reps: '6' },
      );
      expect(last).toContain('## Actual\n- Жим: 62.5x8\n- Bench Press: 60x7\n');
    });

    test('without expected, the fallback check also counts the alias lines', async () => {
      const { store } = open(actual, { 'exercises.md': exercisesMd });
      await store.readLogs('alex');
      expect(await store.updateSet('alex', '2026-12-14', 'Bench Press', 0, null)).toContain(
        '## Actual\n- Жим: 60x7\n- Bench Press: 60x6\n',
      );
    });

    test('setAt and updateSetInLog take the alias map; without it only the literal name matches', () => {
      const aliases = parseAliases(exercisesMd);
      expect(setAt(md, 'Bench Press', 0, aliases)).toEqual({ load: '60', reps: '8' });
      expect(setAt(md, 'Bench Press', 2, aliases)).toEqual({ load: '60', reps: '6' });
      expect(updateSetInLog(md, 'Bench Press', 2, null, aliases)).toBe('## Actual\n- Жим: 60x8, 60x7\n');
      expect(setAt(md, 'Bench Press', 0)).toEqual({ load: '60', reps: '6' });
    });

    test("a row name that is also another row's alias goes to that row, as on the page", async () => {
      const both = '| Exercise | Aliases |\n|---|---|\n| Incline Bench | Bench Press |\n| Bench Press | bp |\n';
      const lines = '- Bench Press: 60x8\n- bp: 70x3\n';
      const { store } = open(lines, { 'exercises.md': both });
      const logged = (await store.readLogs('alex'))['2026-12-14']!.actual;
      expect(logged.filter(l => l.exercise === 'Bench Press').flatMap(l => l.sets)).toEqual([
        { load: '70', reps: '3' },
      ]);
      expect(setAt(`## Actual\n${lines}`, 'Bench Press', 0, parseAliases(both))).toEqual({ load: '70', reps: '3' });
    });
  });
});
