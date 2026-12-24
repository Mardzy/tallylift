import { describe, expect, it } from 'vitest';
import catalog from '../exercises.catalog.json';
import { exerciseNames } from '../lib/exercise-catalog.ts';
import { LEGACY_NAMES, coachEntries, legacyTarget, withLegacyNames } from '../lib/exercise-legacy.ts';
import { parseCoachRows } from '../lib/parse-log.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import type { ExerciseNames } from '../lib/types.ts';
import { parseExerciseTable, resolveExercise } from './fixtures/coach-plugin/exercises.mjs';

const TABLE = `| Exercise | Aliases | Equipment | Muscles | Main |
|---|---|---|---|---|
| Back Squat | squat; присед | barbell; rack | quads; glutes | yes |
| Pause Squat | paused squat | barbell; rack | quads | yes |
| Leg Extension | leg extension | machine:leg-extension | quads | no |
`;
const LOG = `---\ndate: 2026-12-14\nsession: Legs\nstatus: done\n---\n\n## Actual\n- Back Squat: 100x5\n- Pause Squat: 80x3\n`;

describe('old names', () => {
  it('only point at catalog exercises', () => {
    const ids = new Set(Object.keys(catalog));
    expect(Object.entries(LEGACY_NAMES).filter(([, id]) => !ids.has(id))).toEqual([]);
  });

  it('rename nothing when the catalog is not in the store', () => {
    expect(legacyTarget('Back Squat', {})).toBeUndefined();
    expect(withLegacyNames(new Map([['squat', 'Back Squat']]), {})).toEqual(new Map([['squat', 'Back Squat']]));
  });

  it('hide the hand-written duplicates of catalog exercises', () => {
    expect(exerciseNames['Barbell Back Squat']?.archived).toBe(true);
    expect(exerciseNames['Barbell Squat']?.archived).toBeUndefined();
  });
});

describe('through the store', () => {
  const make = (tree: Record<string, string>) => createFsStore(memoryFs(tree), exerciseNames);
  const files = {
    '.coach.json': '{"default_athlete":"paul"}',
    'exercises.md': TABLE,
    'athletes/paul/log/2026-12-14.md': LOG,
  };

  it('counts a set logged as Back Squat under the catalog name, aliases included', async () => {
    const day = (await make(files).readLogs('paul'))['2026-12-14'];
    expect(day?.actual.map(a => a.exercise)).toEqual(['Barbell Squat', 'Pause Squat']);
  });

  it('lists coach rows that are not an old name for a catalog exercise', async () => {
    const names: ExerciseNames = await make(files).readExerciseNames();
    expect(names['Pause Squat']).toMatchObject({
      name: 'Pause Squat',
      equipment: 'barbell',
      primaryMuscles: ['quadriceps'],
    });
    expect(names['Back Squat']).toBeUndefined();
    expect(names['Leg Extension']?.equipment).toBe('machine');
    expect(names['Barbell Squat']).toBeDefined();
  });

  it('does not touch the log file or exercises.md', async () => {
    const mem = memoryFs(files);
    const store = createFsStore(mem, exerciseNames);
    await store.readLogs('paul');
    await store.readExerciseNames();
    expect(await mem.readText('athletes/paul/log/2026-12-14.md')).toBe(LOG);
    expect(await mem.readText('exercises.md')).toBe(TABLE);
  });
});

describe('coachEntries', () => {
  it('skips rows the list already has, and lists the rest', () => {
    const rows = parseCoachRows(TABLE);
    expect(Object.keys(coachEntries(rows, { 'pause squat': { name: 'x', kit: '', side: '' } }))).toEqual([
      'Back Squat',
      'Leg Extension',
    ]);
  });
});

describe('the coach table after a set is logged under a catalog name', () => {
  const table = (extra = '') => `${TABLE}${extra}`;
  const logSet = async (md: string | null, exercise: string) => {
    const mem = memoryFs({
      '.coach.json': '{"default_athlete":"paul"}',
      ...(md === null ? {} : { 'exercises.md': md }),
    });
    await createFsStore(mem, exerciseNames).appendSet('paul', '2026-12-24', exercise, '100', '5');
    return (await mem.exists('exercises.md')) ? await mem.readText('exercises.md') : null;
  };
  const plugin = async (md: string, name: string) =>
    (resolveExercise(name, parseExerciseTable(md)) as { canonical: string } | null)?.canonical;

  it('adds the catalog name as an alias on the row that stands for it, so the plugin finds it', async () => {
    const md = (await logSet(table(), 'Barbell Squat'))!;
    expect(md).toContain('| Back Squat | squat; присед; Barbell Squat |');
    expect(await plugin(md, 'Barbell Squat')).toBe('Back Squat');
    expect(await plugin(md, 'Back Squat')).toBe('Back Squat');
    expect(md.match(/Back Squat/g)).toHaveLength(1);
  });

  it('adds a row of its own when no row stands for it, in the coach words, and only once', async () => {
    const md = (await logSet(table(), 'Ab Roller'))!;
    expect(await plugin(md, 'Ab Roller')).toBe('Ab Roller');
    expect(md.split('\n').filter(l => l.startsWith('| Ab Roller'))).toHaveLength(1);
    expect(await logSet(md, 'Ab Roller')).toBe(md);
  });

  it('leaves a name the plugin already resolves, and a folder with no exercises.md, alone', async () => {
    expect(await logSet(table(), 'Pause Squat')).toBe(table());
    expect(await logSet(null, 'Barbell Squat')).toBeNull();
  });
});
