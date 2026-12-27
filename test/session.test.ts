import { fileURLToPath } from 'node:url';
import { describe, expect, test, vi } from 'vitest';
import { handleApiRequest, readData, reviewPage, sessionIndex } from '../lib/api.ts';
import { removeExerciseRow, upsertExerciseRow, validateExercise } from '../lib/exercise-edit.ts';
import {
  moveSession,
  parseProgram,
  setRotation,
  setSession,
  setSplitInfo,
  validateSession,
  validateSlot,
} from '../lib/program.ts';
import { planNext, dueIndex, rotationList } from '../lib/active.ts';
import {
  STARTER,
  TEMPLATES,
  applyPlanToProgram,
  coverageNotes,
  customPlan,
  exampleFor,
  examplePlan,
  formatReps,
  parseReps,
  planToLog,
  planToProgram,
  roundSets,
  validatePlan,
} from '../lib/templates.ts';
import { ageOn, formatDateInput, isIsoDate, parseDateInput } from '../lib/dates.ts';
import {
  formatHeight,
  parseImperialHeight,
  fromKg,
  splitInches,
  toKg,
  showLoad,
  storeLoad,
  showSet,
} from '../lib/units.ts';
import {
  validateMeasurement,
  parseProfile,
  setProfile,
  validateProfileFields,
  validateWeight,
} from '../lib/profile.ts';
import { readFileSync } from 'node:fs';
import { addSetToLog, updateSetInLog } from '../lib/log-set.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { sampleFiles } from '../src/data/sample.ts';
import { applyAliases, parseAliases, parseLog, parseSets } from '../lib/parse-log.ts';
import { parseReview } from '../lib/parse-review.ts';
import { buildReview, isoWeek } from '../lib/review.ts';
import { buildSession, currentIndex } from '../lib/session.ts';
import { storeSource } from '../src/data/source.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import { nodeFs } from '../lib/store/node-fs.ts';
import type { TrainingStore } from '../lib/store/types.ts';
import type { ExerciseNames, ParsedLog } from '../lib/types.ts';
import realNames from '../exercises.json';

const log = (session: string, body: string, status = 'done'): ParsedLog =>
  parseLog(`---\nsession: ${session}\nstatus: ${status}\n---\n\n${body}`);
const sets = (text: string) => parseSets(text).map(({ load, reps }) => `${load}x${reps}`);

const exercises: ExerciseNames = {
  'Underhand Lat Pulldown': { name: 'Underhand Lat Pulldown', kit: 'Technogym', side: '' },
  'Hand-Height Bayesian Curl': { name: 'Bayesian Curl', kit: 'D handle', side: 'L/R' },
};

describe('parsing', () => {
  test('plan and actual lines', () => {
    const l = log(
      'Pull A',
      '## Plan\n- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s (baseline)\n\n## Actual\n- Underhand Lat Pulldown: 85x9\n',
      'planned',
    );
    expect(l).toMatchObject({ session: 'Pull A', status: 'planned' });
    expect(l.plan[0]?.sets).toEqual([
      { load: '85', reps: '9+' },
      { load: '70', reps: '10' },
      { load: '70', reps: 'AMRAP' },
    ]);
    expect(l.actual[0]?.sets).toEqual([{ load: '85', reps: '9' }]);
  });

  test('Windows line endings', () => {
    const l = parseLog('---\r\nsession: Push A\r\n---\r\n## Plan\r\n- Underhand Lat Pulldown: 80 x 8\r\n');
    expect(l.session).toBe('Push A');
    expect(l.plan[0]?.sets).toEqual([{ load: '80', reps: '8' }]);
  });

  test.each([
    ['80x10x3', ['80x10', '80x10', '80x10']],
    ['BW+10x8, BW x 12', ['BW+10x8', 'BWx12']],
    ['80х8, 70*9, 60×10', ['80x8', '70x9', '60x10']],
    ['80x8 -- prev 90x5', ['80x8']],
    ['80x8 - was 90x5', ['80x8']],
    ['80x8 — per side, 10 x 20 kg', ['80x8']],
    ['12.5x9, 10.2x12', ['12.5x9', '10.2x12']],
  ])('sets in %s', (text, expected) => {
    expect(sets(text)).toEqual(expected);
  });

  test('aliases from exercises.md rename exercises', () => {
    const aliases = parseAliases(
      '| Exercise | Aliases | Equipment |\n|---|---|---|\n| Back Squat | squat; squats | barbell |\n',
    );
    const l = applyAliases(log('Legs', '## Actual\n- Squats: 100x5\n- Back Squat: 110x3\n'), aliases);
    expect(l.actual.map(a => a.exercise)).toEqual(['Back Squat', 'Back Squat']);
  });
});

describe('buildSession', () => {
  const plan =
    '## Plan\n- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP\n- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9\n';
  const logs = {
    '2026-11-01': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 80x8\n'),
    // Two lines for one exercise (weight changed mid-exercise): both count.
    '2026-11-21': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 85x8\n- Underhand Lat Pulldown: 70x9\n'),
    // An unfinished day is never "Previous".
    '2026-11-25': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 60x3\n', 'planned'),
    '2026-12-08': log(
      'Pull A',
      `${plan}\n## Actual\n- Underhand Lat Pulldown: 85x9\n- Underhand Lat Pulldown: 70x10, 70x6\n`,
      'planned',
    ),
  };

  test('previous, goals and Did', () => {
    const s = buildSession(logs, exercises, '2026-12-08');
    expect(s).toMatchObject({ title: 'Pull A', longDate: 'Tuesday 8 December', setCount: 3 });
    const [pulldown, curl] = s.rows;
    expect(pulldown).toMatchObject({
      previous: ['85 × 8', '70 × 9'],
      previousDate: "Nov. 21 '26",
      did: ['85 × 9', '70 × 10', '70 × 6'],
    });
    expect(pulldown?.goals[2]).toEqual({ load: '70', reps: 'max', note: '30 s rest' });
    expect(curl).toMatchObject({ name: 'Bayesian Curl', side: 'L/R', previous: [], previousDate: '', did: null });
  });

  test('Now is the first exercise with nothing reported', () => {
    const rows = buildSession(logs, exercises, '2026-12-08').rows;
    expect(currentIndex(rows)).toBe(1);
    expect(currentIndex(rows.slice(0, 1))).toBe(-1);
  });

  test('set 3 shows only when an exercise has one', () => {
    const legs = { '2026-12-09': log('Legs', '## Plan\n- Underhand Lat Pulldown: 80 x 8, 70 x 10\n', 'planned') };
    expect(buildSession(legs, exercises, '2026-12-09').setCount).toBe(2);
  });

  test('an exercise the list does not have shows under its log name (#911)', () => {
    const unknown = { '2026-12-08': log('Push A', '## Plan\n- Mystery Press: 40 x 8\n') };
    expect(buildSession(unknown, exercises, '2026-12-08').rows[0]).toMatchObject({ name: 'Mystery Press', kit: '' });
  });

  test('errors: no plan, no log', () => {
    const empty = { '2026-11-21': log('Session', '## Cardio\n- Run 30min\n') };
    expect(() => buildSession(empty, exercises, '2026-11-21')).toThrow(/no "## Plan" lines/);
    expect(() => buildSession(logs, exercises, '2026-12-07')).toThrow(/no log file/);
  });

  test('sets for an exercise outside the plan get a row of their own (#821)', () => {
    const quick = {
      '2026-12-08': log(
        'Pull A',
        `${plan}\n## Actual\n- Underhand Lat Pulldown: 85x9\n- Barbell Curl: 20x5, 20x4\n`,
        'planned',
      ),
    };
    const { rows } = buildSession(quick, exercises, '2026-12-08');
    expect(rows.map(r => r.id)).toEqual(['Underhand Lat Pulldown', 'Hand-Height Bayesian Curl', 'Barbell Curl']);
    expect(rows[2]).toMatchObject({ name: 'Barbell Curl', goals: [], did: ['20 × 5', '20 × 4'] });
  });

  test('a day with sets and no plan builds from its sets, and the index lists it but never opens on it (#821)', () => {
    const free = {
      '2026-12-02': log('Session', '## Actual\n- Barbell Curl: 20x5\n'),
      '2026-12-08': log('Pull A', plan, 'planned'),
    };
    expect(buildSession(free, exercises, '2026-12-02')).toMatchObject({
      title: 'Session',
      rows: [{ did: ['20 × 5'] }],
    });
    const index = sessionIndex(free, exercises, {}, '2026-12-10');
    expect(index.dates).toEqual(['2026-12-02', '2026-12-08']);
    expect(index.initialDate).toBe('2026-12-08');
    expect(sessionIndex({ '2026-12-02': free['2026-12-02'] }, exercises, {}, '2026-12-10').initialDate).toBeNull();
    // A day dated ahead with sets is real data as well; an exercise missing from the catalogue still shows, by its id.
    const ahead = { '2027-01-01': log('Session', '## Actual\n- Mystery Press: 40x8\n') };
    expect(sessionIndex(ahead, exercises, {}, '2026-12-10').dates).toEqual(['2027-01-01']);
    expect(buildSession(ahead, exercises, '2027-01-01').rows[0]).toMatchObject({ name: 'Mystery Press' });
  });
});

describe('reviews', () => {
  const review = parseReview(
    '---\nfrom: 2026-11-16\nto: 2026-12-06\n---\n## Analysis\nPulldown is **up**.\n\n- Grew: pulldown\n- Flat: curl\n\n' +
      '## Proposals\n1. [point] Curl: set 2 at 10.2\n   - Why: under 6 reps\n   - Decision: applied 2026-12-06\n' +
      '2. [structural] New block\n   - Why: stalled\n3. Keep rows\n\n## Report\n```text\nSam, since 2026-11-16\n  PRs: none\n```\n',
  );
  const logs = {
    '2026-11-17': log(
      'Pull A',
      '## Actual\n- Underhand Lat Pulldown: 80x8, 70x9\n- Hand-Height Bayesian Curl: 12.5x9\n',
    ),
    '2026-11-28': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 85x9\n- Hand-Height Bayesian Curl: 12.5x9\n'),
    '2026-12-01': log('Push A', '## Actual\n- Mystery Press: 40x8\n'),
    // Unfinished days and days outside the period don't count.
    '2026-12-05': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 50x3\n', 'planned'),
    '2026-12-08': log('Pull A', '## Actual\n- Underhand Lat Pulldown: 50x3\n'),
  };

  test('parse a review file', () => {
    expect(review).toMatchObject({
      from: '2026-11-16',
      to: '2026-12-06',
      mock: false,
      report: 'Sam, since 2026-11-16\n  PRs: none',
    });
    expect(review.analysis).toEqual([
      { text: 'Pulldown is up.', bullet: false },
      { text: 'Grew: pulldown', bullet: true },
      { text: 'Flat: curl', bullet: true },
    ]);
    expect(review.proposals).toEqual([
      { kind: 'point', change: 'Curl: set 2 at 10.2', why: 'under 6 reps', decision: 'applied 2026-12-06' },
      { kind: 'structural', change: 'New block', why: 'stalled', decision: 'undecided' },
      { kind: 'point', change: 'Keep rows', why: '', decision: 'undecided' },
    ]);
  });

  test('lifts, trends and weeks come from the logs', () => {
    const r = buildReview(logs, exercises, '2026-W49', review);
    expect(r).toMatchObject({ title: 'Review', period: '16 Nov – 6 Dec 2026' });
    expect(r.weeks).toEqual([
      { week: 'W47', sessions: 1 },
      { week: 'W48', sessions: 1 },
      { week: 'W49', sessions: 1 },
    ]);
    // In split order (Push A before Pull A); a name missing from exercises.json shows as logged.
    expect(r.lifts.map(l => [l.name, l.session, l.times, l.first.set, l.latest.set, l.trend])).toEqual([
      ['Mystery Press', 'Push A', 1, '40 × 8', '40 × 8', 'once'],
      ['Underhand Lat Pulldown', 'Pull A', 2, '80 × 8', '85 × 9', 'up'],
      ['Bayesian Curl', 'Pull A', 2, '12.5 × 9', '12.5 × 9', 'flat'],
    ]);
    expect(() => buildReview(logs, exercises, 'x', { ...review, from: '' })).toThrow(/needs "from:" and "to:"/);
  });

  test('ISO weeks', () => {
    expect(['2026-01-01', '2026-11-16', '2026-11-22', '2026-12-08', '2027-01-01'].map(isoWeek)).toEqual([
      'W1',
      'W47',
      'W47',
      'W50',
      'W53',
    ]);
  });
});

describe('API over any TrainingStore', () => {
  // An in-memory store: the template for a database- or API-backed one.
  const memory: TrainingStore = {
    defaultAthlete: async () => 'sam',
    readLogs: async () => ({
      '2026-12-10': log('Push A', '## Plan\n- Underhand Lat Pulldown: 80 x 8\n', 'planned'),
      '2026-12-11': log('Push A', '## Plan\n- Mystery Press: 40 x 8\n', 'planned'),
    }),
    readExerciseNames: async () => exercises,
    readReviews: async () => ({ '2026-W50': parseReview('---\nfrom: 2026-12-01\nto: 2026-12-10\nmock: true\n---\n') }),
  };

  test('GET /sessions opens on the newest day that builds', async () => {
    expect(await handleApiRequest({ store: memory }, '/sessions')).toEqual({
      status: 200,
      body: {
        dates: ['2026-12-10', '2026-12-11'],
        initialDate: '2026-12-11',
        errors: {},
        reviews: ['2026-W50'],
      },
    });
  });

  test('GET /sessions leaves a plan dated after today out, so removing todayIso() there fails', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 10, 12) });
    try {
      const { body } = await handleApiRequest({ store: memory }, '/sessions');
      expect(body).toMatchObject({ dates: ['2026-12-10'], initialDate: '2026-12-10' });
      expect((body as { errors: object }).errors).toEqual({});
    } finally {
      vi.useRealTimers();
    }
  });

  test('GET /sessions/:date returns the page data, or 404 with the reason', async () => {
    const ok = await handleApiRequest({ store: memory }, '/sessions/2026-12-10?x=1');
    expect((ok.body as { rows: { name: string }[] }).rows[0]?.name).toBe('Underhand Lat Pulldown');
    expect(await handleApiRequest({ store: memory }, '/sessions/2026-12-12')).toEqual({
      status: 404,
      body: { error: 'no log file for 2026-12-12; plan the session first' },
    });
  });

  test('GET /reviews/:id returns the review page data, or 404', async () => {
    const ok = await handleApiRequest({ store: memory }, '/reviews/2026-W50');
    expect(ok.body).toMatchObject({ title: 'Mock review', lifts: [], proposals: [] });
    expect((await handleApiRequest({ store: memory }, '/reviews/2026-W01')).status).toBe(404);
  });
});

describe('the sample data', () => {
  const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
  const store = createFsStore(nodeFs(here('../sample-data')), realNames as ExerciseNames);

  test('exercises.json is well-formed and covers every planned exercise; every planned day builds', async () => {
    const [logs, names] = await readData({ store });
    for (const [key, d] of Object.entries(names)) {
      expect(typeof d.name, key).toBe('string');
      expect(typeof d.kit, key).toBe('string');
      expect(['', 'L/R'], key).toContain(d.side);
    }
    const planned = Object.values(logs).flatMap(l => l.plan.map(p => p.exercise));
    expect(planned.filter(e => !(e in names))).toEqual([]);
    expect(sessionIndex(logs, names, {}, '2026-12-11').errors).toEqual({});
    expect(sessionIndex(logs, names, {}, '2026-12-11').initialDate).toBe('2026-12-11');
  });

  test('a plan dated after today is not the day the page opens on, in the API and the in-app source', async () => {
    const [logs, names, reviews] = await readData({ store });
    expect(sessionIndex(logs, names, reviews, '2026-12-09').initialDate).toBe('2026-12-08');
    expect(sessionIndex(logs, names, reviews, '2026-12-11').initialDate).toBe('2026-12-11');
    vi.useFakeTimers({ now: new Date(2026, 11, 9, 12) });
    try {
      expect((await storeSource(store).index()).initialDate).toBe('2026-12-08');
    } finally {
      vi.useRealTimers();
    }
  });

  test('every review builds', async () => {
    const [logs, names, reviews] = await readData({ store });
    for (const id of Object.keys(reviews))
      expect(reviewPage(logs, names, reviews, id).lifts.length, id).toBeGreaterThan(0);
  });
});

describe('exercise catalogue', () => {
  const MUSCLES = [
    'abdominals',
    'abductors',
    'adductors',
    'biceps',
    'calves',
    'chest',
    'forearms',
    'glutes',
    'hamstrings',
    'lats',
    'lower back',
    'middle back',
    'neck',
    'quadriceps',
    'shoulders',
    'traps',
    'triceps',
  ];
  test('every exercise has free-exercise-db style facets for search and filters', () => {
    for (const [id, e] of Object.entries(realNames as Record<string, ExerciseNames[string]>)) {
      expect(e.primaryMuscles?.length, id).toBeGreaterThan(0);
      for (const m of e.primaryMuscles ?? []) expect(MUSCLES, id).toContain(m);
      expect(
        ['cable', 'machine', 'barbell', 'dumbbell', 'body only', 'kettlebells', 'bands', 'e-z curl bar', 'other'],
        id,
      ).toContain(e.equipment);
      expect(['beginner', 'intermediate', 'expert'], id).toContain(e.level);
      expect(['compound', 'isolation'], id).toContain(e.mechanic);
      expect(e.category, id).toBe('strength');
      expect(e.aliases?.length, id).toBeGreaterThan(0);
    }
  });
});

describe('logging a set', () => {
  const at = { date: '2026-12-11', exercise: 'Cable Curl' };
  test('adds a new exercise line to ## Actual', () => {
    const md =
      '---\nsession: Pull A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n\n## Actual\n- Row: 80x8\n\n## Notes\nhi\n';
    const out = addSetToLog(md, { ...at, load: '20', reps: '9' });
    expect(parseLog(out).actual).toEqual([
      { exercise: 'Row', sets: [{ load: '80', reps: '8' }] },
      { exercise: 'Cable Curl', sets: [{ load: '20', reps: '9' }] },
    ]);
    expect(out).toContain('## Notes\nhi');
  });
  test('extends an existing line before its note', () => {
    const md = '## Actual\n- Cable Curl: 20x9 — flat bar\n';
    expect(addSetToLog(md, { ...at, exercise: 'cable curl', load: '15', reps: '10' })).toBe(
      '## Actual\n- Cable Curl: 20x9, 15x10 — flat bar\n',
    );
  });
  test('creates the section or the whole file when missing', () => {
    expect(
      parseLog(
        addSetToLog('---\nsession: Legs\n---\n## Plan\n- Leg Press: 100 x 8\n', { ...at, load: 'BW+10', reps: '8' }),
      ).actual[0]?.sets,
    ).toEqual([{ load: 'BW+10', reps: '8' }]);
    const fresh = parseLog(addSetToLog(null, { ...at, load: '20', reps: '8' }));
    expect(fresh).toMatchObject({ status: 'done', actual: [{ exercise: 'Cable Curl' }] });
  });
  test('changes or deletes the Nth set, keeping notes and other exercises', () => {
    const md = '## Actual\n- Row: 80x8\n- Cable Curl: 20x9, 15x10 — flat bar\n- Cable Curl: 10x12\n';
    expect(updateSetInLog(md, 'Cable Curl', 1, { load: '17.5', reps: '11' })).toBe(
      '## Actual\n- Row: 80x8\n- Cable Curl: 20x9, 17.5x11 — flat bar\n- Cable Curl: 10x12\n',
    );
    expect(updateSetInLog(md, 'Cable Curl', 2, null)).toBe(
      '## Actual\n- Row: 80x8\n- Cable Curl: 20x9, 15x10 — flat bar\n',
    );
    expect(updateSetInLog('## Actual\n- Row: 80x8\n', 'Row', 0, null)).toBe('## Actual\n');
    expect(() => updateSetInLog(md, 'Cable Curl', 3, null)).toThrow(/no set 4/);
  });
  test('rejects things that are not a set', () => {
    expect(() => addSetToLog(null, { ...at, load: 'heavy', reps: '8' })).toThrow();
    expect(() => addSetToLog(null, { ...at, load: '20', reps: '' })).toThrow();
  });
  test('appendSet writes through the store and the page shows it', async () => {
    const fs = memoryFs(sampleFiles);
    const store = createFsStore(fs, realNames as ExerciseNames);
    await store.appendSet('sam', '2026-12-11', 'Cable Curl', '20', '10');
    expect(fs.files['athletes/sam/log/2026-12-11.md']).toContain('## Plan\n- Underhand Lat Pulldown: 62.5 x 8+');
    expect((await store.readLogs('sam'))['2026-12-11']?.actual).toEqual([
      { exercise: 'Cable Curl', sets: [{ load: '20', reps: '10' }] },
    ]);
  });
});

describe('exercise editing', () => {
  const ok = {
    name: 'Cable Row',
    kit: '',
    side: '' as const,
    equipment: 'cable',
    muscle: 'lats',
    level: 'beginner',
    mechanic: 'compound',
    aliases: 'row; seated row',
    description: '',
    cues: 'Chest up\n\nPull to hips',
    links: 'Form | https://example.com/x',
  };
  test('validates name, uniqueness and links', () => {
    expect(validateExercise({ ...ok, name: ' ' }, new Set()).errors.name).toMatch(/required/);
    expect(validateExercise({ ...ok, name: 'A|B' }, new Set()).errors.name).toBeDefined();
    expect(validateExercise(ok, new Set(['cable row'])).errors.name).toMatch(/already exists/);
    expect(validateExercise({ ...ok, links: 'not a link' }, new Set()).errors.links).toBeDefined();
    const { value } = validateExercise(ok, new Set());
    expect(value).toMatchObject({
      name: 'Cable Row',
      aliases: ['row', 'seated row'],
      cues: ['Chest up', 'Pull to hips'],
      links: [{ title: 'Form', url: 'https://example.com/x' }],
      primaryMuscles: ['lats'],
    });
  });
  test('coach exercises.md rows are added, replaced and removed without touching the rest', () => {
    const md =
      '<!-- keep -->\n\n| Exercise | Aliases | Equipment | Muscles | Main |\n|---|---|---|---|---|\n| Back Squat | squat | barbell | quads | yes |\n\nNotes below\n';
    const e = {
      name: 'X',
      kit: '',
      side: '' as const,
      aliases: ['a', 'b'],
      equipment: 'cable',
      primaryMuscles: ['lats'],
    };
    const added = upsertExerciseRow(md, 'Cable Row', e);
    expect(added).toContain('| Back Squat | squat | barbell | quads | yes |\n| Cable Row | a; b | cable | lats | no |');
    expect(added.startsWith('<!-- keep -->')).toBe(true);
    expect(added).toContain('Notes below');
    expect(upsertExerciseRow(added, 'cable row', { ...e, aliases: ['z'] })).toContain('| cable row | z |');
    expect(removeExerciseRow(added, 'Cable Row')).toBe(md);
    expect(upsertExerciseRow(null, 'Cable Row', e)).toContain('| Exercise | Aliases |');
  });
  test('saveExercise writes the sidecar and exercises.md, and old logs still resolve through aliases', async () => {
    const fs = memoryFs(sampleFiles);
    const store = createFsStore(fs, realNames as ExerciseNames);
    await store.saveExercise('Face Pull', {
      name: 'Face Pull',
      kit: '',
      side: '',
      aliases: ['rear delt pull'],
      custom: true,
    });
    expect((await store.readExerciseNames())['Face Pull']?.custom).toBe(true);
    expect(JSON.parse(fs.files['exercises.app.json'] ?? '{}')['Face Pull'].name).toBe('Face Pull');
    expect(fs.files['exercises.md']).toContain('| Face Pull | rear delt pull |');
    expect(fs.files['exercises.md']).toContain('| Underhand Lat Pulldown |'); // existing rows kept
    await store.removeExercise('Face Pull');
    expect((await store.readExerciseNames())['Face Pull']).toBeUndefined();
    expect(fs.files['exercises.md']).not.toContain('Face Pull');
  });
});

describe('program.md (split, sessions, slots)', () => {
  const md = readFileSync(fileURLToPath(new URL('../sample-data/athletes/sam/program.md', import.meta.url)), 'utf8');
  test('parses the title, rotation, sessions, slots and keeps notes', () => {
    const p = parseProgram(md);
    expect(p.title).toBe("Sam's pull and push split");
    expect(p.description).toBe('A small demo split with fake data.');
    expect(p.rotation).toEqual(['Pull A', 'Push A']);
    expect(p.sessions.map(s => s.name)).toEqual(['Pull A', 'Push A']);
    expect(p.sessions[0]?.sections[0]?.slots[1]).toEqual({
      exercise: 'Cable Curl',
      sets: '2 x 8–10',
      rpe: '9',
      notes: 'Flat bar',
    });
  });
  test('editing one session leaves every other line of the file untouched', () => {
    const p = parseProgram(md);
    const pull = p.sessions[0]!;
    pull.sections[0]!.slots.push({ exercise: 'Seated Cable Row', sets: '2 x 8–10', rpe: '9', notes: '' });
    const out = setSession(md, 'Pull A', pull);
    expect(out).toContain('| Seated Cable Row | 2 x 8–10 | 9 |  |');
    expect(out).toContain('## Progression rules\n- 10 clean reps on a set moves it up next session.');
    expect(out).toContain('### Push A');
    expect(out).toContain('## Deload rules\n- Reactive, never scheduled.');
    expect(out.replace(/\| Seated Cable Row.*\n/, '')).toBe(md.replace(/\n{2,}(?=### Push A)/, '\n\n'));
    expect(parseProgram(out).sessions[0]?.sections[0]?.slots).toHaveLength(3);
  });
  test('add, rename, delete, duplicate and reorder sessions; sections', () => {
    const added = setSession(md, null, {
      name: 'Legs',
      description: 'Quads first.',
      sections: [
        { name: 'Main', slots: [{ exercise: 'Leg Press', sets: '3 x 8', rpe: '', notes: '' }] },
        { name: 'Finisher', slots: [{ exercise: 'Seated Calf Raise', sets: '2 x 12', rpe: '', notes: '' }] },
      ],
      extra: '',
    });
    const p = parseProgram(added);
    expect(p.sessions.map(s => s.name)).toEqual(['Pull A', 'Push A', 'Legs']);
    expect(p.sessions[2]).toMatchObject({
      description: 'Quads first.',
      sections: [{ name: 'Main' }, { name: 'Finisher' }],
    });
    expect(added).toContain('## Deload rules'); // the later section is still there, after the new session
    expect(added.indexOf('### Legs')).toBeLessThan(added.indexOf('## Deload rules'));
    const renamed = setSession(added, 'Legs', { ...p.sessions[2]!, name: 'Leg Day' });
    expect(parseProgram(renamed).sessions.map(s => s.name)).toEqual(['Pull A', 'Push A', 'Leg Day']);
    expect(parseProgram(setSession(renamed, 'Leg Day', null)).sessions.map(s => s.name)).toEqual(['Pull A', 'Push A']);
    expect(parseProgram(moveSession(added, 'Legs', -1)).sessions.map(s => s.name)).toEqual([
      'Pull A',
      'Legs',
      'Push A',
    ]);
    expect(moveSession(added, 'Pull A', -1)).toBe(added);
    expect(() => setSession(md, 'Nope', null)).toThrow(/no session/);
    expect(
      parseProgram(setSession('# Program: X\n', null, { name: 'A', description: '', sections: [], extra: '' }))
        .sessions[0]?.name,
    ).toBe('A');
  });
  test('rotation and split info edits keep the rest of the line and file', () => {
    const rot = setRotation(md, ['Push A', 'Pull A', 'Legs']);
    expect(rot).toContain('- rotation: Push A → Pull A → Legs, with Legs fitted in flexibly');
    expect(parseProgram(rot).rotation).toEqual(['Push A', 'Pull A', 'Legs']);
    expect(setRotation('# P\n\n## Sessions\n', ['A'])).toContain('## Meta\n- rotation: A');
    const info = setSplitInfo(md, 'Renamed', 'New text.');
    expect(info.startsWith('# Program: Renamed\n\nNew text.\n\n## Meta')).toBe(true);
    expect(info).toContain('### Pull A');
  });
  test('validates names and slots', () => {
    expect(validateSession('', [])).toMatch(/required/);
    expect(validateSession('pull a', ['Pull A'])).toMatch(/already exists/);
    expect(validateSession('A|B', [])).toBeTruthy();
    expect(validateSession('Legs', ['Pull A'])).toBeNull();
    expect(validateSlot({ exercise: '', sets: '3 x 8', rpe: '', notes: '' })).toBeTruthy();
    expect(validateSlot({ exercise: 'X', sets: '', rpe: '', notes: '' })).toMatch(/required/);
    expect(validateSlot({ exercise: 'X', sets: '3 x 8', rpe: '', notes: '' })).toBeNull();
  });
});

describe('profile block', () => {
  const coach = '# Sam\n\n## Injuries\n\nNone.\n';
  test('writes only its own block and round-trips', () => {
    const p = {
      age: null,
      birthDate: '1990-06-15',
      heightCm: 180,
      goals: ['Pull-up x 10'],
      weights: [
        { date: '2026-12-01', kg: 80 },
        { date: '2026-12-08', kg: 79.5 },
      ],
      measurements: [
        { date: '2026-12-01', waist: 84, calf: 38.5 },
        { date: '2026-12-08', neck: 38, armLeft: 35.5, armRight: 36, thighRight: 60 },
      ],
    };
    const out = setProfile(coach, p);
    expect(out.startsWith(coach.trimEnd())).toBe(true);
    expect(parseProfile(out)).toEqual({
      ...p,
      weights: [
        { date: '2026-12-08', kg: 79.5 },
        { date: '2026-12-01', kg: 80 },
      ],
      measurements: [p.measurements[1], p.measurements[0]],
    });
    const again = setProfile(out, { ...p, goals: ['x'] });
    expect(again.startsWith(coach.trimEnd())).toBe(true);
    expect(again.match(/tallylift:profile -->/g)).toHaveLength(2); // start and end markers, once
    expect(parseProfile(again).birthDate).toBe('1990-06-15');
    expect(parseProfile(setProfile(coach, { ...p, birthDate: null, age: 41 })).age).toBe(41); // an old age survives until a date is entered
  });
  test('validation and unit conversion', () => {
    expect(
      validateProfileFields({ birthDate: '01/01/2090', height: '', goals: '' }, 'metric').errors.birthDate,
    ).toBeTruthy();
    expect(
      validateProfileFields({ birthDate: '15/06/1990', height: '70', goals: 'a\n\nb' }, 'imperial').value,
    ).toMatchObject({ birthDate: '1990-06-15', heightCm: 177.8, goals: ['a', 'b'] });
    expect(validateWeight('01/12/2026', '180', 'imperial', []).kg).toBe(81.65);
    expect(validateWeight('01/12/2026', '80', 'metric', ['2026-12-01']).error).toMatch(/already/);
    expect(validateWeight('', '80', 'metric', []).error).toBeTruthy();
    expect(validateWeight('31/02/2026', '80', 'metric', []).error).toMatch(/real date/);
  });
  test('measurements: any single field, cm stored, units and range validated', () => {
    expect(validateMeasurement('01/12/2026', { waist: '82' }, 'metric', []).value).toEqual({
      date: '2026-12-01',
      waist: 82,
    });
    expect(validateMeasurement('01/12/2026', { waist: '32' }, 'imperial', []).value).toEqual({
      date: '2026-12-01',
      waist: 81.28,
    });
    expect(validateMeasurement('01/12/2026', {}, 'metric', []).errors.form).toMatch(/at least one/);
    expect(validateMeasurement('01/12/2026', { neck: '5' }, 'metric', []).errors.neck).toMatch(
      /Neck must be 10 to 250 cm/,
    );
    expect(validateMeasurement('01/12/2026', { waist: '80' }, 'metric', ['2026-12-01']).errors.date).toMatch(/already/);
  });
  test('units convert for display and typing only', () => {
    expect(showLoad('45.36', 'imperial')).toBe('100');
    expect(showLoad('BW+10', 'imperial')).toBe('BW+22');
    expect(storeLoad('100', 'imperial')).toBe('45.36');
    expect(storeLoad('62.5', 'metric')).toBe('62.5');
    expect(showSet('62.5 × 8', 'metric')).toBe('62.5 × 8');
    expect(showSet('45.36 × 8', 'imperial')).toBe('100 × 8');
  });
  test('height in feet and inches round-trips', () => {
    expect(splitInches(180.34)).toEqual({ ft: 5, inch: 11 });
    expect(formatHeight(180.34, 'imperial')).toBe(`5'11"`);
    expect(formatHeight(172.72, 'imperial')).toBe(`5'8"`);
    for (const t of [`5'8"`, '5 8', '5ft 8in', '5-8', '5’8”', '68', '5.0 8'])
      expect(parseImperialHeight(t), t).toBe(t === '5.0 8' ? 'NaN' : '68');
    expect(parseImperialHeight('')).toBe('');
    expect(parseImperialHeight('tall')).toBe('NaN');
    expect(parseImperialHeight('5')).toBe('60');
    expect(formatHeight(180, 'metric')).toBe('180 cm');
    expect(fromKg(toKg(175, 'imperial'), 'imperial')).toBe(175);
  });
  test('dates', () => {
    expect(parseDateInput('5/6/1990')).toBe('1990-06-05');
    expect(parseDateInput('29/02/2023')).toBeNull();
    expect(formatDateInput('1990-06-05')).toBe('1990-06-05');
    expect(parseDateInput('1990-6-5')).toBe('1990-06-05');
    expect(parseDateInput('2023-02-29')).toBeNull();
    expect(ageOn('1990-06-15', '2026-06-14')).toBe(35);
    expect(ageOn('1990-06-15', '2026-06-15')).toBe(36);
  });
});

describe('sample splits and the wizard', () => {
  const lib = realNames as unknown as import('../lib/types.ts').ExerciseNames;
  test('every template exercise is in the library; every session has a sensible size', () => {
    for (const t of TEMPLATES) {
      expect(t.rotation.length).toBe(t.sessions.length);
      for (const sess of t.sessions) {
        expect(sess.slots.length).toBeGreaterThanOrEqual(4);
        for (const k of sess.slots) expect(lib[k.ex], `${t.id}: ${k.ex}`).toBeTruthy();
      }
    }
    expect(TEMPLATES.map(t => t.id)).toEqual(
      expect.arrayContaining(['full-body', 'upper-lower-4', 'ppl', 'body-part-5']),
    );
  });
  test('the starter is one full body workout of 8 different exercises, 2 sets each, covering every main area', () => {
    const plan = examplePlan(exampleFor(STARTER));
    expect(plan.rotation).toEqual(['Full body']);
    expect(plan.sessions.map(x => x.slots.length)).toEqual([8]);
    expect(new Set(plan.sessions.flatMap(x => x.slots.map(k => k.exercise))).size).toBe(8);
    expect(plan.sessions[0]!.slots.every(k => k.sets === 2)).toBe(true);
    const areas = {
      legs: ['quadriceps', 'hamstrings', 'glutes'],
      chest: ['chest'],
      back: ['lats', 'middle back'],
      shoulders: ['shoulders'],
      abs: ['abdominals'],
    };
    for (const sess of plan.sessions)
      for (const [area, muscles] of Object.entries(areas))
        expect(
          sess.slots.some(k => muscles.includes(lib[k.exercise]!.primaryMuscles![0]!)),
          `${sess.name}: ${area}`,
        ).toBe(true);
  });
  test('the starter never works the same muscle in two exercises in a row, and does the big lifts before arms and abs', () => {
    const slots = examplePlan(exampleFor(STARTER)).sessions[0]!.slots.slice(0, 8);
    const m = slots.map(k => lib[k.exercise]!.primaryMuscles![0]!);
    for (let i = 1; i < m.length; i++)
      expect(m[i], `${slots[i]!.exercise} follows ${slots[i - 1]!.exercise}`).not.toBe(m[i - 1]);
    expect(slots.slice(0, 5).filter(k => lib[k.exercise]!.mechanic === 'compound').length).toBeGreaterThanOrEqual(4);
  });
  test('the starter uses machines only, plus ab work on the floor', () => {
    for (const k of examplePlan(exampleFor(STARTER)).sessions.flatMap(x => x.slots)) {
      const e = lib[k.exercise]!;
      expect(
        e.equipment === 'machine' || (e.equipment === 'body only' && e.primaryMuscles![0] === 'abdominals'),
        k.exercise,
      ).toBe(true);
    }
  });
  test('every example explains who it suits', () => {
    for (const t of TEMPLATES) for (const text of Object.values(t.guide)) expect(text.length, t.id).toBeGreaterThan(5);
  });
  test('sets per round follow the rotation, and the notes name muscles with no direct work', () => {
    const plan = examplePlan(exampleFor('ppl'));
    const once = roundSets(plan, lib).chest!;
    expect(once).toBeGreaterThan(0);
    expect(roundSets({ ...plan, rotation: [...plan.rotation, 'Push'] }, lib).chest).toBe(once * 2);
    expect(coverageNotes({ chest: 6, hamstrings: 0 })).toEqual(['No direct hamstrings work']);
  });
  test('writes a real program and a planned log the app reads back', () => {
    const plan = examplePlan(exampleFor('ppl'));
    const program = parseProgram(planToProgram(plan));
    expect(program.rotation).toEqual(['Push', 'Pull', 'Legs']);
    expect(program.sessions.map(x => x.name)).toEqual(['Push', 'Pull', 'Legs']);
    expect(program.sessions[0]!.sections[0]!.slots[0]).toMatchObject({
      exercise: 'Barbell Bench Press',
      sets: '3 x 5–8',
    });
    const written = parseLog(planToLog(plan, '2026-12-14'));
    expect(written.plan[0]?.exercise).toBe('Barbell Bench Press');
    expect(written.plan[0]?.sets).toHaveLength(3);
    expect(planToLog(plan, '2026-12-14')).toMatch(/Barbell Bench Press: 40 x 5-8, 40 x 5-8, 40 x 5-8/);
  });
});

describe('what Today shows', () => {
  const prog =
    '# Program: X\n\n## Meta\n- rotation: Push → Pull\n\n## Sessions\n\n### Push\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Barbell Bench Press | 3 x 5–8 | | |\n\n### Pull\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Pull-Up | 2 x 6–10 | | |\n';
  const day = (session: string, done: boolean) =>
    parseLog(
      `---\ndate: 2026-12-01\nsession: ${session}\nstatus: ${done ? 'done' : 'planned'}\n---\n\n## Plan\n- Barbell Bench Press: 40 x 5-8, 40 x 5-8${done ? '\n\n## Actual\n- Barbell Bench Press: 42.5x8, 42.5x7' : ''}\n`,
    );
  test('a finished day from before today leads to the next session in the rotation, with last weights', () => {
    const next = planNext({ '2026-12-01': day('Push', true) }, prog, '2026-12-02');
    expect(next?.date).toBe('2026-12-02');
    expect(next?.text).toContain('session: Pull');
    expect(next?.text).toContain('Pull-Up: BW x 6-10, BW x 6-10');
  });
  test('it wraps round and reuses the last weight for the same exercise', () => {
    const pull = parseLog(
      '---\ndate: 2026-12-02\nsession: Pull\nstatus: done\n---\n\n## Plan\n- Pull-Up: BW x 6-10\n\n## Actual\n- Pull-Up: BW+5x8\n',
    );
    const next = planNext({ '2026-12-01': day('Push', true), '2026-12-02': pull }, prog, '2026-12-03');
    expect(next?.text).toContain('session: Push');
    expect(next?.text).toContain('Barbell Bench Press: 42.5 x 5-8, 42.5 x 5-8, 42.5 x 5-8');
  });
  test('nothing is created while a day is in progress, finished today, or planned for today', () => {
    expect(planNext({ '2026-12-01': day('Push', false) }, prog, '2026-12-02')).toBeNull();
    expect(planNext({ '2026-12-01': day('Push', true) }, prog, '2026-12-01')).toBeNull();
    expect(planNext({}, null, '2026-12-01')).toBeNull();
  });
  test('with no day yet, the first session of the rotation is planned', () => {
    expect(planNext({}, prog, '2026-12-01')?.text).toContain('session: Push');
  });
});

describe('flexible split building', () => {
  test('a custom split starts empty and must be filled in before it is valid', () => {
    const plan = customPlan(['Day 1', 'Day 2']);
    expect(plan.rotation).toEqual(['Day 1', 'Day 2']);
    expect(validatePlan(plan).map(i => i.code)).toEqual(['session-empty', 'session-empty']);
    plan.sessions.forEach(s => s.slots.push({ exercise: 'Leg Press', sets: 3, reps: [8, 12], kg: 60 }));
    expect(validatePlan(plan)).toEqual([]);
    plan.sessions[1]!.name = 'day 1';
    expect(validatePlan(plan).map(i => i.code)).toContain('session-name-duplicate');
    plan.sessions[1]!.name = '';
    expect(validatePlan(plan).map(i => i.code)).toContain('session-name-missing');
    plan.sessions[1]!.name = 'Day 2';
    plan.sessions[0]!.slots[0]!.sets = 0;
    expect(validatePlan(plan).map(i => i.code)).toContain('sets-out-of-range');
  });
  test('reps text', () => {
    expect(parseReps('8-12')).toEqual([8, 12]);
    expect(parseReps('8–12')).toEqual([8, 12]);
    expect(parseReps('10')).toEqual([10, 10]);
    expect(parseReps('12-8')).toBeNull();
    expect(parseReps('abc')).toBeNull();
    expect(formatReps([8, 12])).toBe('8-12');
  });
  test('a custom plan writes a program with its own session names and rotation', () => {
    const plan = customPlan(['Heavy day', 'Light day']);
    plan.sessions.forEach(s => s.slots.push({ exercise: 'Leg Press', sets: 3, reps: [8, 12], kg: 60 }));
    const p = parseProgram(planToProgram(plan));
    expect(p.sessions.map(x => x.name)).toEqual(['Heavy day', 'Light day']);
    expect(p.rotation).toEqual(['Heavy day', 'Light day']);
  });
});

describe("replacing a split keeps the program's other notes", () => {
  test('old sessions go, progression rules stay', () => {
    const md =
      '# Program: Old\n\n## Meta\n- rotation: A → B\n\n## Progression rules\n- Add weight at the top of the range.\n\n## Sessions\n\n### A\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Leg Press | 3 x 8–12 | | |\n\n### B\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Leg Press | 3 x 8–12 | | |\n\n## Deload rules\n- Reactive.\n';
    const plan = customPlan(['Push', 'Pull']);
    plan.sessions.forEach(x => x.slots.push({ exercise: 'Pull-Up', sets: 3, reps: [6, 10], kg: 0 }));
    const out = applyPlanToProgram(md, plan);
    const p = parseProgram(out);
    expect(p.sessions.map(x => x.name)).toEqual(['Push', 'Pull']);
    expect(p.rotation).toEqual(['Push', 'Pull']);
    expect(out).toContain('Add weight at the top of the range.');
    expect(out).toContain('## Deload rules');
  });
});

describe('the rotation, due session', () => {
  const prog = (rot: string[], names: string[]) =>
    parseProgram(
      `# Program: T\n\n## Meta\n- rotation: ${rot.join(' → ')}\n\n## Sessions\n${names.map(n => `### ${n}\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Squat | 3 x 5 | | |\n`).join('\n')}`,
    );
  const ppl = prog(['Push A', 'Pull A', 'Legs', 'Push B', 'Pull B'], ['Push A', 'Pull A', 'Legs', 'Push B', 'Pull B']);
  const next = (h: string[]) => {
    const l = rotationList(ppl);
    return l[dueIndex(l, h)]!.name;
  };
  test('starts at the first session and follows the order, wrapping round', () => {
    expect(next([])).toBe('Push A');
    expect(next(['Push A', 'Pull A', 'Legs', 'Push B', 'Pull B'])).toBe('Push A');
  });
  test('after hockey replaced a session, the rotation carries on', () => {
    expect(next(['Push A', 'Pull A', 'Legs', 'Push B'])).toBe('Pull B');
    expect(next(['Push A', 'Pull A', 'Legs', 'Push B', 'Pull B', 'Push A', 'Pull A'])).toBe('Legs');
    expect(next(['Push A', 'Pull A', 'Legs', 'Pull A'])).toBe('Push B'); // an old test said Legs: Pull A repeated no longer pulls the rotation back (bump, don't skip, #29)
    expect(next(['Push A', 'Push A'])).toBe('Pull A'); // repeating
  });
  test('a session outside the rotation does not move the due session', () => {
    expect(next(['Push A', 'Legs with a friend', 'Pull A'])).toBe('Legs');
  });
  test('a full body rotation of four named sessions', () => {
    const f = prog(
      ['Full body A', 'Full body B', 'Full body C', 'Full body D'],
      ['Full body A', 'Full body B', 'Full body C', 'Full body D'],
    );
    const l = rotationList(f);
    expect(l.map(x => x.name)).toEqual(['Full body A', 'Full body B', 'Full body C', 'Full body D']);
    expect(l[dueIndex(l, ['Full body A', 'Full body B', 'Full body C'])]!.name).toBe('Full body D'); // #29: C alone no longer jumps the pointer, so the history is in order
  });
});

describe('isIsoDate', () => {
  test('accepts real dates, leap day included', () => {
    expect(isIsoDate('2026-12-31')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true);
  });
  test('rejects impossible dates and text', () => {
    for (const bad of ['2026-13-45', '2026-02-30', '2026-02-29', 'abc', '2026-1-1', ''])
      expect(isIsoDate(bad)).toBe(false);
  });
});
