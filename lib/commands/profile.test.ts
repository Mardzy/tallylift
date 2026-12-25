import { describe, expect, it } from 'vitest';
import { formatDateInput } from '../dates.ts';
import { parseProfile, setProfile, validateMeasurement, validateProfileFields, type Profile } from '../profile.ts';
import { memoryFs } from '../store/memory-fs.ts';
import { FIXTURES, NAMES, readTree } from '../../test/store-helpers.ts';
import { toKg } from '../units.ts';
import { createCommandRunner, type CommandContext } from './define.ts';
import { addBodyweight, addMeasurement, deleteEntry, editEntry, editProfile } from './profile.ts';
import { changedByStore, runCommand, sampleFiles, SAMPLE_CTX } from './test-helpers.ts';

const PROFILE = 'athletes/sam/profile.md';
/** sample-data/ plus a profile with an app block (two bodyweights, one measurements day, birth date, height, goals). */
const seed = () => ({ ...sampleFiles(), [PROFILE]: readTree(FIXTURES)['athletes/alex/profile.md']! });
const IMPERIAL: CommandContext = { ...SAMPLE_CTX, units: 'imperial' };
const profileAfter = (changed: Record<string, string | null>) => parseProfile(changed[PROFILE] ?? null);

/** The Profile screens' own store calls (src/ProfileScreen.tsx), for parity. */
const screen = {
  saveWeight: (iso: string, value: string, units: CommandContext['units'], old?: string) => (md: string | null) => {
    const cur = parseProfile(md);
    const weights = [...cur.weights.filter(w => w.date !== old), { date: iso, kg: toKg(Number(value), units) }];
    return setProfile(md, { ...cur, weights });
  },
  saveMeasurement: (value: NonNullable<ReturnType<typeof validateMeasurement>['value']>, old?: string) => {
    return (md: string | null) => {
      const cur = parseProfile(md);
      return setProfile(md, { ...cur, measurements: [...cur.measurements.filter(m => m.date !== old), value] });
    };
  },
  remove: (change: (p: Profile) => Profile) => (md: string | null) => setProfile(md, change(parseProfile(md))),
};

describe('add_bodyweight', () => {
  it('writes what the Add bodyweight form writes', async () => {
    const { result, changed } = await runCommand(
      addBodyweight,
      { date: '2026-12-11', value: 84.6 },
      SAMPLE_CTX,
      seed(),
    );
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-11', kg: 84.6 } });
    expect(changed).toEqual(
      await changedByStore(s => s.updateProfile('sam', screen.saveWeight('2026-12-11', '84.6', 'metric')), seed()),
    );
  });

  it('creates profile.md as the form does when there is none', async () => {
    const { changed } = await runCommand(addBodyweight, { date: '2026-12-11', value: 80 });
    expect(changed).toEqual(
      await changedByStore(s => s.updateProfile('sam', screen.saveWeight('2026-12-11', '80', 'metric'))),
    );
  });

  it('stores lb as kg with the screens rounding', async () => {
    const { changed } = await runCommand(addBodyweight, { date: '2026-12-11', value: 175 }, IMPERIAL, seed());
    expect(profileAfter(changed).weights[0]).toEqual({ date: '2026-12-11', kg: 79.38 });
    expect(changed).toEqual(
      await changedByStore(s => s.updateProfile('sam', screen.saveWeight('2026-12-11', '175', 'imperial')), seed()),
    );
  });

  it('sets no range limit', async () => {
    const { result } = await runCommand(addBodyweight, { date: '2026-12-11', value: 900 }, SAMPLE_CTX, seed());
    expect(result.ok).toBe(true);
  });

  it.each([
    [{ date: '2026-12-11', value: 0 }, ['value']],
    [{ date: '11/12/2026', value: 80 }, ['date']],
    [{ date: '2026-12-13', value: 80 }, ['date']],
    [{ value: 80 }, ['date']],
  ])('refuses %j as invalid_input, writing nothing', async (input, path) => {
    const { result, changed } = await runCommand(addBodyweight, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path }] } });
    expect(changed).toEqual({});
  });

  it('refuses a day that already has one', async () => {
    const { result, changed } = await runCommand(addBodyweight, { date: '2026-12-10', value: 80 }, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: PROFILE } });
    expect(changed).toEqual({});
  });
});

describe('add_measurement', () => {
  const values = [
    { name: 'waist', value: 90.5 },
    { name: 'armLeft', value: 38 },
  ];

  it('writes what the Add measurements form writes', async () => {
    const { result, changed } = await runCommand(addMeasurement, { date: '2026-12-11', values }, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-11', waist: 90.5, armLeft: 38 } });
    const form = validateMeasurement('11/12/2026', { waist: '90.5', armLeft: '38' }, 'metric', ['2026-12-03']).value!;
    expect(changed).toEqual(await changedByStore(s => s.updateProfile('sam', screen.saveMeasurement(form)), seed()));
  });

  it('stores inches as cm with the screens rounding', async () => {
    const typed = [{ name: 'waist', value: 34.5 }];
    const { changed } = await runCommand(addMeasurement, { date: '2026-12-11', values: typed }, IMPERIAL, seed());
    expect(profileAfter(changed).measurements[0]).toEqual({ date: '2026-12-11', waist: 87.63 });
    const form = validateMeasurement('11/12/2026', { waist: '34.5' }, 'imperial', ['2026-12-03']).value!;
    expect(changed).toEqual(await changedByStore(s => s.updateProfile('sam', screen.saveMeasurement(form)), seed()));
  });

  it.each([
    [{ date: '2026-12-11', values: [] }, ['values']],
    [{ date: '2026-12-11', values: [{ name: 'wrist', value: 17 }] }, ['values', 0, 'name']],
    [{ date: '2026-12-11', values: [values[0], values[0]] }, ['values']],
    [{ date: '2026-12-13', values }, ['date']],
  ])('refuses %j as invalid_input', async (input, path) => {
    const { result, changed } = await runCommand(addMeasurement, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path }] } });
    expect(changed).toEqual({});
  });

  it('refuses a day that already has some', async () => {
    const { result } = await runCommand(addMeasurement, { date: '2026-12-03', values }, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'already_exists' });
  });
});

describe('edit_profile', () => {
  it('writes what the Edit profile form writes', async () => {
    const input = { birthDate: '1990-05-17', height: 182.5, goals: ['Squat 140', 'Waist under 88 cm'] };
    const { result, changed } = await runCommand(editProfile, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: true, value: { birthDate: '1990-05-17', heightCm: 182.5 } });
    const form = validateProfileFields(
      { birthDate: formatDateInput('1990-05-17'), height: '182.5', goals: 'Squat 140\nWaist under 88 cm' },
      'metric',
    ).value!;
    const viaForm = await changedByStore(
      s => s.updateProfile('sam', md => setProfile(md, { ...parseProfile(md), ...form })),
      seed(),
    );
    expect(changed).toEqual(viaForm);
  });

  it('changes only the details given', async () => {
    const { changed } = await runCommand(editProfile, { height: 71 }, IMPERIAL, seed());
    const after = profileAfter(changed);
    expect(after.heightCm).toBe(180.34);
    expect(after.birthDate).toBe('1986-02-01');
    expect(after.goals).toEqual(['Build muscle', 'Waist under 90 cm']);
  });

  it('clears a detail given null', async () => {
    const { changed } = await runCommand(editProfile, { height: null, goals: [] }, SAMPLE_CTX, seed());
    expect(profileAfter(changed)).toMatchObject({ heightCm: null, goals: [] });
  });

  it.each([
    [{}, []],
    [{ birthDate: '2027-01-01' }, ['birthDate']],
    [{ height: -1 }, ['height']],
    [{ goals: ['two\nlines'] }, ['goals', 0]],
    [{ age: 40 }, []],
  ])('refuses %j as invalid_input', async (input, path) => {
    const { result, changed } = await runCommand(editProfile, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path }] } });
    expect(changed).toEqual({});
  });
});

describe('edit_entry', () => {
  it('writes what the Edit bodyweight form writes', async () => {
    const input = { kind: 'bodyweight', date: '2026-12-10', value: 84.9 };
    const { result, changed } = await runCommand(editEntry, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-10', kg: 84.9 } });
    const viaForm = screen.saveWeight('2026-12-10', '84.9', 'metric', '2026-12-10');
    expect(changed).toEqual(await changedByStore(s => s.updateProfile('sam', viaForm), seed()));
  });

  it('changes only the measurements given, as the prefilled form does', async () => {
    const input = { kind: 'measurements', date: '2026-12-03', values: [{ name: 'waist', value: 91 }] };
    const { changed } = await runCommand(editEntry, input, SAMPLE_CTX, seed());
    expect(profileAfter(changed).measurements[0]).toEqual({
      date: '2026-12-03',
      chest: 104,
      waist: 91,
      armLeft: 38,
      armRight: 38.5,
    });
    const typed = { chest: '104', waist: '91', armLeft: '38', armRight: '38.5' };
    const form = validateMeasurement('03/12/2026', typed, 'metric', []).value!;
    expect(changed).toEqual(
      await changedByStore(s => s.updateProfile('sam', screen.saveMeasurement(form, '2026-12-03')), seed()),
    );
  });

  it('stores lb as kg', async () => {
    const { changed } = await runCommand(
      editEntry,
      { kind: 'bodyweight', date: '2026-12-10', value: 187 },
      IMPERIAL,
      seed(),
    );
    expect(profileAfter(changed).weights[0]).toEqual({ date: '2026-12-10', kg: 84.82 });
  });

  it.each([
    [{ kind: 'bodyweight', date: '2026-12-10' }, ['value']],
    [{ kind: 'measurements', date: '2026-12-03' }, ['values']],
    [{ kind: 'bodyweight', date: '2026-12-10', value: 80, values: [{ name: 'waist', value: 90 }] }, []],
    [{ kind: 'weight', date: '2026-12-10', value: 80 }, ['kind']],
  ])('refuses %j as invalid_input', async (input, path) => {
    const { result, changed } = await runCommand(editEntry, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path }] } });
    expect(changed).toEqual({});
  });

  it.each([
    [{ kind: 'bodyweight', date: '2026-12-11', value: 80 }],
    [{ kind: 'measurements', date: '2026-12-10', values: [{ name: 'waist', value: 90 }] }],
  ])('returns not_found for a day with no entry: %j', async input => {
    const { result, changed } = await runCommand(editEntry, input, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'not_found', detail: { path: PROFILE } });
    expect(changed).toEqual({});
  });

  it('returns stale when the entry goes between the read and the write, writing nothing', async () => {
    const fs = memoryFs(seed());
    let reads = 0;
    const racing = {
      ...fs,
      readText: async (path: string) => {
        if (path === PROFILE && ++reads === 2)
          fs.files[PROFILE] = fs.files[PROFILE]!.replace('| 2026-12-10 | 85.2 |\n', '');
        return fs.readText(path);
      },
    };
    const runner = createCommandRunner(racing, NAMES);
    const before = fs.files[PROFILE];
    const result = await runner.run(editEntry, SAMPLE_CTX, { kind: 'bodyweight', date: '2026-12-10', value: 84 });
    expect(result).toMatchObject({ ok: false, code: 'stale', detail: { path: PROFILE }, wrote: [] });
    expect(fs.files[PROFILE]).not.toBe(before);
    expect(fs.files[PROFILE]).not.toContain('| 84 |');
  });
});

describe('delete_entry', () => {
  it.each([
    ['bodyweight', '2026-12-10', (p: Profile) => ({ ...p, weights: p.weights.filter(w => w.date !== '2026-12-10') })],
    ['measurements', '2026-12-03', (p: Profile) => ({ ...p, measurements: [] })],
  ] as const)('deletes a %s entry as the Delete button does', async (kind, date, change) => {
    const { result, changed } = await runCommand(deleteEntry, { kind, date }, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: true, value: { kind, date } });
    expect(changed).toEqual(await changedByStore(s => s.updateProfile('sam', screen.remove(change)), seed()));
  });

  it('returns not_found for a day with no entry, and with no profile at all', async () => {
    const missing = await runCommand(deleteEntry, { kind: 'bodyweight', date: '2026-12-11' }, SAMPLE_CTX, seed());
    expect(missing.result).toMatchObject({ ok: false, code: 'not_found' });
    const none = await runCommand(deleteEntry, { kind: 'bodyweight', date: '2026-12-10' });
    expect(none).toMatchObject({ result: { ok: false, code: 'not_found' }, changed: {} });
  });

  it('refuses a bad date as invalid_input', async () => {
    const { result } = await runCommand(deleteEntry, { kind: 'bodyweight', date: 'yesterday' }, SAMPLE_CTX, seed());
    expect(result).toMatchObject({ ok: false, code: 'invalid_input', detail: { issues: [{ path: ['date'] }] } });
  });
});
