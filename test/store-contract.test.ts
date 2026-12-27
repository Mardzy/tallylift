// The contract with the coach plugin: the app reads the files the coach writes, and what the app
// writes is what the coach would write for the same set (and passes the coach's validator).
// Fixtures in test/fixtures/coach are anonymised copies of the shapes in the `training` repo.
import { describe, expect, test } from 'vitest';
import { applyAliases, parseAliases, parseLog } from '../lib/parse-log.ts';
import { parseProfile, setProfile } from '../lib/profile.ts';
import { parseProgram, setRotation, setSession } from '../lib/program.ts';
import { rangeDate } from '../lib/session.ts';
import { upsertExerciseRow } from '../lib/exercise-edit.ts';
import { FIXTURES, coachLineErrors, coachLogErrors, readTree, storeOver } from './store-helpers.ts';

const files = readTree(FIXTURES);
const LOG = 'athletes/alex/log';

describe('reading what the coach writes', () => {
  test('every fixture log is valid for the coach to begin with', () => {
    for (const [path, text] of Object.entries(files))
      if (path.startsWith(LOG)) expect(coachLogErrors(text), path).toEqual([]);
  });

  test('a done day: notes after the dash are not sets, per-side notes stay out of the numbers', () => {
    const log = parseLog(files[`${LOG}/2026-12-08.md`]!);
    expect(log).toMatchObject({ session: 'Push A', status: 'done' });
    expect(log.actual).toEqual([
      {
        exercise: 'Weighted Dip',
        note: 'belt; set 2 after walking the gym',
        sets: [
          { load: 'BW+20', reps: '7' },
          { load: 'BW+10', reps: '9' },
        ],
      },
      {
        exercise: 'Cable Lateral Raise',
        note: 'per side; top R14/L15 (logged reps = weaker side)',
        sets: [
          { load: '10.2', reps: '14' },
          { load: '10.2', reps: '12' },
          { load: '10.2', reps: '11' },
        ],
      },
    ]);
    expect(log.plan[0]?.sets).toEqual([
      { load: 'BW+20', reps: '6+' },
      { load: 'BW+10', reps: '9+' },
    ]);
  });

  test('x<count>, @rpe, (miss: ...), a -- note and a Cardio section', () => {
    const log = parseLog(files[`${LOG}/2026-12-10.md`]!);
    expect(log.actual).toEqual([
      { exercise: 'Back Squat', sets: [...Array(3).fill({ load: '100', reps: '5' }), { load: '110', reps: '2' }] },
      {
        exercise: 'Leg Press',
        note: 'total plate weight',
        sets: [
          { load: '200', reps: '10' },
          { load: '160', reps: '10' },
        ],
      },
    ]);
  });

  test("a planned day from the coach's template (empty Actual, empty Notes)", () => {
    const log = parseLog(files[`${LOG}/2026-12-15.md`]!);
    expect(log).toMatchObject({ session: 'Push A', status: 'planned', actual: [] });
    expect(log.plan.map(p => p.sets.length)).toEqual([2, 1]);
  });

  test("exercises.md aliases from the coach's generated table", () => {
    const aliases = parseAliases(files['exercises.md']!);
    const log = applyAliases(parseLog('## Actual\n- squats: 100x5\n- Lat pulldown: 80x8\n'), aliases);
    expect(log.actual.map(a => a.exercise)).toEqual(['Back Squat', 'Underhand Lat Pulldown']);
  });

  test('program.md: title, rotation chain out of a long rotation line, sessions and rules', () => {
    const p = parseProgram(files['athletes/alex/program.md']!);
    expect(p).toMatchObject({
      title: "Alex's hypertrophy split",
      status: 'active',
      rotation: ['Push A', 'Pull A', 'Legs'],
    });
    expect(p.sessions.map(s => [s.name, s.sections.flatMap(x => x.slots.map(k => k.exercise))])).toEqual([
      ['Push A', ['Weighted Dip', 'Cable Lateral Raise']],
      ['Pull A', ['Underhand Lat Pulldown']],
      ['Legs', ['Leg Press', 'Back Squat']],
    ]);
    expect(p.sessions[0]?.sections[0]?.slots[0]?.notes).toBe('Belt. Last (2026-12-08): BW+20x7, BW+10x9.');
  });

  test("profile.md: the app block is read, the coach's sections are not", () => {
    const p = parseProfile(files['athletes/alex/profile.md']!);
    expect(p).toMatchObject({ birthDate: '1986-02-01', heightCm: 180, goals: ['Build muscle', 'Waist under 90 cm'] });
    expect(p.weights).toEqual([
      { date: '2026-12-10', kg: 85.2 },
      { date: '2026-12-03', kg: 85.9 },
    ]);
    expect(p.measurements).toEqual([{ date: '2026-12-03', chest: 104, waist: 92, armLeft: 38, armRight: 38.5 }]);
  });
});

describe('writing what the coach would write', () => {
  test("logging on the coach's planned day: the same file /coach:log writes for that set", async () => {
    const { fs, store } = storeOver(files);
    await store.readLogs('alex');
    await store.appendSet('alex', '2026-12-15', 'Weighted Dip', 'BW+20', '8');
    await store.appendSet('alex', '2026-12-15', 'Weighted Dip', 'bw + 10', '10');
    expect(fs.files[`${LOG}/2026-12-15.md`]).toBe(
      files[`${LOG}/2026-12-15.md`]!.replace('status: planned', 'status: done').replace(
        '## Actual\n',
        '## Actual\n- Weighted Dip: BW+20x8, BW+10x10\n',
      ),
    );
  });

  test('a new day: front matter, then ## Actual, valid for the coach', async () => {
    const { fs, store } = storeOver(files);
    await store.appendSet('alex', '2026-12-16', 'Leg Press', '205', '9');
    expect(fs.files[`${LOG}/2026-12-16.md`]).toBe(
      '---\ndate: 2026-12-16\nsession: Session\nstatus: done\n---\n\n## Actual\n- Leg Press: 205x9\n',
    );
  });

  test("everything the app writes passes the coach's validator", async () => {
    const { fs, store } = storeOver(files);
    await store.readLogs('alex');
    await store.appendSet('alex', '2026-12-10', 'Back Squat', '60', '8'); // after a miss marker
    await store.appendSet('alex', '2026-12-10', 'Leg Press', '220', '6'); // before a -- note
    await store.updateSet('alex', '2026-12-10', 'Back Squat', 1, { load: '102.5', reps: '5' }); // inside 100x5x3 @8
    await store.updateSet('alex', '2026-12-08', 'Cable Lateral Raise', 2, null);
    await store.appendSet('alex', '2026-12-15', 'Cable Lateral Raise', '10.2', '15');
    await store.appendSet('alex', '2026-12-16', 'Back Squat', 'BW', '20');
    for (const [path, text] of Object.entries(fs.files))
      if (path.startsWith(LOG)) expect(coachLogErrors(text), path).toEqual([]);
    expect(fs.files[`${LOG}/2026-12-10.md`]).toContain(
      '- Back Squat: 100x5 @8, 102.5x5, 100x5 @8, 110x2 (miss: bottom)\n- Back Squat: 60x8\n- Leg Press: 200x10, 160x10, 220x6 -- total plate weight\n',
    );
  });

  test('the app refuses sets the coach would reject', async () => {
    const { store } = storeOver(files);
    for (const [load, reps] of [
      ['20', 'AMRAP'],
      ['20', '8+'],
      ['20', '0'],
      ['heavy', '5'],
      ['20', '8.5'],
    ]) {
      await expect(
        store.appendSet('alex', '2026-12-15', 'Leg Press', load!, reps!),
        `${load} x ${reps}`,
      ).rejects.toThrow(/not a set/);
    }
    expect(coachLineErrors('- Leg Press: 20x8')).toEqual([]);
  });

  test('the app writes any load and reps typed, past what the coach calls plausible (Paul, 2026-12-20)', async () => {
    const { fs, store } = storeOver(files);
    await store.appendSet('alex', '2026-12-15', 'Leg Press', '1200', '101');
    expect(fs.files[`${LOG}/2026-12-15.md`]).toContain('- Leg Press: 1200x101\n');
    // The coach's validate flags it; that call is the coach's, not a limit in the app.
    expect(coachLineErrors('- Leg Press: 1200x101')).not.toEqual([]);
  });

  test('deleting the last set of a planned day makes it planned again', async () => {
    const { fs, store } = storeOver(files);
    await store.appendSet('alex', '2026-12-15', 'Weighted Dip', 'BW+20', '8');
    await store.updateSet('alex', '2026-12-15', 'Weighted Dip', 0, null);
    expect(fs.files[`${LOG}/2026-12-15.md`]).toBe(files[`${LOG}/2026-12-15.md`]);
  });

  test("program and profile edits leave the coach's lines alone", () => {
    const program = files['athletes/alex/program.md']!;
    const p = parseProgram(program);
    const legs = p.sessions.find(s => s.name === 'Legs')!;
    const edited = setRotation(
      setSession(program, 'Legs', { ...legs, sections: [{ name: '', slots: legs.sections[0]!.slots.slice(0, 1) }] }),
      ['Pull A', 'Push A', 'Legs'],
    );
    const untouched = (md: string) => md.split('## Sessions')[0]!.replace(/^- rotation: .*$/m, '');
    expect(untouched(edited)).toBe(untouched(program));
    expect(edited).toContain('- rotation: Pull A → Push A → Legs, with Legs fitted in flexibly: once every 1–2 weeks.');
    expect(edited.split('### Legs')[0]).toBe(
      program.split('### Legs')[0]!.replace('Push A → Pull A → Legs', 'Pull A → Push A → Legs'),
    );

    const profile = files['athletes/alex/profile.md']!;
    const out = setProfile(profile, { ...parseProfile(profile), heightCm: 181 });
    expect(out.split('<!-- tallylift:profile -->')[0]).toBe(profile.split('<!-- tallylift:profile -->')[0]);
    expect(parseProfile(out).heightCm).toBe(181);
  });

  test("exercises.md: an app edit keeps the coach's Main column and its equipment and muscle lists", () => {
    const md = files['exercises.md']!;
    const squat = {
      name: 'Back Squat',
      kit: '',
      side: '' as const,
      aliases: ['squat', 'squats', 'barbell squat'],
      equipment: 'barbell',
      primaryMuscles: ['quads'],
    };
    // Only an app-only field changed (a cue): the coach's row stays as it was.
    expect(upsertExerciseRow(md, 'Back Squat', { ...squat, cues: ['Brace'] })).toBe(md);
    // New aliases: only that cell changes; "barbell; rack" and the four muscles are kept.
    const out = upsertExerciseRow(md, 'Back Squat', { ...squat, aliases: ['squat'] });
    expect(out).toContain('| Back Squat | squat | barbell; rack | quads; glutes; hamstrings; lower-back | yes |');
    expect(out.replace(/^\| Back Squat .*\n/m, '')).toBe(md.replace(/^\| Back Squat .*\n/m, ''));
    // A value that is not in the coach's list is a real change and replaces it.
    expect(
      upsertExerciseRow(md, 'Back Squat', { ...squat, equipment: 'machine', primaryMuscles: ['glutes'] }),
    ).toContain(
      '| Back Squat | squat; squats; barbell squat | machine | quads; glutes; hamstrings; lower-back | yes |',
    );
    expect(upsertExerciseRow(md, 'Back Squat', { ...squat, primaryMuscles: ['calves'] })).toContain(
      '| barbell; rack | calves | yes |',
    );
  });
});

describe('lib/ against training/coach-ui/lib (see lib/store/CONTRACT.md)', () => {
  test("review periods keep coach-ui's compact date form", () => {
    expect(rangeDate('2026-12-08')).toBe('8 Dec');
  });
});
