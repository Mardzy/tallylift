// Format compatibility: every folder under test/fixtures/formats/ is a data folder written by a released
// format. Every later version must open it, and must keep what it does not understand when it writes.
// A release that changes the format adds a new fixture folder in the same PR (lib/store/CONTRACT.md).
import { readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { nextUp, planText } from '../lib/active.ts';
import { parseAliases } from '../lib/parse-log.ts';
import { parseProgram, setMetaLine } from '../lib/program.ts';
import { parseProfile, setProfile } from '../lib/profile.ts';
import { buildSession } from '../lib/session.ts';
import { readTree, storeOver } from './store-helpers.ts';

const ROOT = fileURLToPath(new URL('./fixtures/formats', import.meta.url));
const formats = readdirSync(ROOT).filter(n => statSync(`${ROOT}/${n}`).isDirectory());

test('there is a fixture folder for every released format', () => {
  expect(formats).toContain('v0.1');
  expect(formats).toContain('v0.3');
  expect(formats).toContain('v0.4');
});

test('format v0.4 reads its superset from the plan and the split', async () => {
  const files = readTree(`${ROOT}/v0.4`);
  const { store } = storeOver(files);
  const logs = await store.readLogs('casey');
  const rows = buildSession(logs, await store.readExerciseNames(), '2026-12-05').rows;
  expect(rows.map(r => r.superset)).toEqual(['A', 'A']);
  const pull = parseProgram(files['athletes/casey/program.md']!).sessions[0]!;
  expect(planText(pull, logs, '2026-12-06')).toContain('— superset A\n- Cable Curl');
});

test('format v0.3 reads its warm-up sets apart from the working sets', async () => {
  const { store } = storeOver(readTree(`${ROOT}/v0.3`));
  const day = (await store.readLogs('casey'))['2026-12-03']!;
  expect(day.warmup).toEqual([
    {
      exercise: 'Chest Press',
      sets: [
        { load: '20', reps: '5' },
        { load: '30', reps: '3' },
      ],
    },
  ]);
  expect(day.actual[0]?.sets).toHaveLength(3);
});

describe.each(formats)('format %s opens in this version', format => {
  const files = () => readTree(`${ROOT}/${format}`);

  test('reads the plan, next up, a log day, the exercise list and the profile', async () => {
    const { store } = storeOver(files());
    const athlete = await store.defaultAthlete();
    expect(athlete).toBe('casey');
    const logs = await store.readLogs(athlete);
    expect(Object.keys(logs).sort()).toEqual(['2026-12-01', '2026-12-03', '2026-12-05']);
    expect(logs['2026-12-03']?.status).toBe('done');
    expect(
      logs['2026-12-03']?.actual.find(a => a.exercise === 'Chest Press')?.sets.map(s => `${s.load}x${s.reps}`),
    ).toEqual(['40x10', '40x9', '40x8']);
    const program = parseProgram(files()[`athletes/${athlete}/program.md`]!);
    expect(program.sessions.map(s => s.name)).toEqual(['Pull A', 'Push A']);
    // Pull A and Push A are done, the planned day does not count: Pull A is next.
    expect(nextUp(program, logs)?.name).toBe('Pull A');
    const names = await store.readExerciseNames();
    expect(names['Chest Press']).toMatchObject({ kit: 'Plate loaded', equipment: 'machine' });
    expect(parseAliases(files()['exercises.md']!).get('lat pulldown')).toBe('Underhand Lat Pulldown');
    const profile = parseProfile((await store.readProfileMd(athlete))!);
    expect(profile).toMatchObject({ birthDate: '1990-05-01', heightCm: 175, goals: ['Get stronger'] });
    expect(profile.weights).toEqual([
      { date: '2026-12-04', kg: 70.5 },
      { date: '2026-12-01', kg: 71 },
    ]);
    expect(profile.measurements[0]).toMatchObject({ date: '2026-12-01', waist: 80 });
  });

  test('saving the profile unchanged rewrites nothing', async () => {
    const { store, fs } = storeOver(files());
    const before = await fs.readText('athletes/casey/profile.md');
    await store.updateProfile('casey', md => setProfile(md, parseProfile(md)));
    expect(await fs.readText('athletes/casey/profile.md')).toBe(before);
  });
});

describe('unknown content is read and written back, never dropped', () => {
  const base = readTree(`${ROOT}/v0.1`);
  const day = 'athletes/casey/log/2026-12-01.md';

  test('a log with extra front matter and an unknown section keeps both when a set is added', async () => {
    const text = base[day]!.replace('status: done\n', 'status: done\nfeel: 4\nfuture_field: kept\n').replace(
      '## Notes',
      '## Warmup\n- future section\n\n## Notes',
    );
    const { store, fs } = storeOver({ ...base, [day]: text });
    await store.appendSet('casey', '2026-12-01', 'Cable Curl', '15', '8');
    const after = await fs.readText(day);
    expect(after).toContain('future_field: kept');
    expect(after).toContain('feel: 4');
    expect(after).toContain('## Warmup\n- future section');
    expect(after).toContain('Made-up note.');
    expect(after).toContain('15x8');
  });

  test('a program with an unknown meta line and section keeps them when it is edited', async () => {
    const path = 'athletes/casey/program.md';
    const text =
      base[path]!.replace('- status: active\n', '- status: active\n- future_key: kept\n') +
      '\n## Future section\n- kept\n';
    const { store, fs } = storeOver({ ...base, [path]: text });
    expect(parseProgram(text).sessions.length).toBe(2);
    await store.updateProgram('casey', md => setMetaLine(md, 'status', 'paused'));
    const after = await fs.readText(path);
    expect(after).toContain('- status: paused');
    expect(after).toContain('- future_key: kept');
    expect(after).toContain('## Future section\n- kept');
  });

  test('a profile with unknown sections keeps them when the app block is saved', () => {
    const md = '# Profile\n\n## Future section\n- kept\n';
    const out = setProfile(md, { ...parseProfile(md), heightCm: 170 });
    expect(out).toContain('## Future section\n- kept');
    expect(out).toContain('height_cm: 170');
  });

  test('exercises.app.json with unknown fields is read, and other exercises survive a save', async () => {
    const sidecar = JSON.stringify({ 'Cable Curl': { name: 'Cable Curl', kit: '', side: '', futureField: 'kept' } });
    const { store, fs } = storeOver({ ...base, 'exercises.app.json': sidecar });
    const names = await store.readExerciseNames();
    expect((names['Cable Curl'] as unknown as Record<string, unknown>).futureField).toBe('kept');
    await store.saveExercise('Chest Press', { name: 'Chest Press', kit: 'Plate loaded', side: '' });
    const after = JSON.parse(await fs.readText('exercises.app.json')) as Record<string, Record<string, unknown>>;
    expect(after['Cable Curl']?.futureField).toBe('kept');
    expect(after['Chest Press']?.kit).toBe('Plate loaded');
  });

  test('.coach.json with unknown keys is read (the app never writes it)', async () => {
    const config = '{ "schema": 1, "default_athlete": "casey", "future": { "a": 1 } }';
    const { store } = storeOver({ ...base, '.coach.json': config });
    expect(await store.defaultAthlete()).toBe('casey');
  });
});
