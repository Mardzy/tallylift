import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX, sampleFiles } from '../../commands/test-helpers.ts';
import { WRITE_CAP } from './write.ts';
import {
  crashesAfterWrite,
  removeSplit,
  failsAfterOutsideEdit,
  failsAfterWrite,
  logSet,
  sampleWrites,
  setBodyweight,
} from './test-tools.ts';

const DAY = '2026-12-12';
const LOG = `athletes/sam/log/${DAY}.md`;
const PROFILE = 'athletes/sam/profile.md';
const set = (load: number, reps: number) => ({ exercise: 'Bench Press', load, reps, date: DAY });

describe('your numbers only', () => {
  it.each([
    ['62,5 for 5', 62.5, 5],
    ['62.5 for 5', 62.5, 5],
    ['80x8', 80, 8],
    ['80 for 8', 80, 8],
  ])('applies a set typed as %s', async (text, load, reps) => {
    const { fs, writes } = sampleWrites();
    const outcome = await writes.beginTurn(text, SAMPLE_CTX).call(logSet, set(load, reps));
    expect(outcome).toMatchObject({ status: 'applied', action: expect.any(String), files: [LOG] });
    expect(fs.files[LOG]).toContain(`${load}`);
  });

  it('proposes a set whose load the person never typed, and writes nothing', async () => {
    const { fs, writes } = sampleWrites();
    const outcome = await writes.beginTurn('80 for 8', SAMPLE_CTX).call(logSet, set(82.5, 8));
    expect(outcome).toEqual({ status: 'proposed', proposal: 'p1', reason: 'untyped_numbers', untyped: [82.5] });
    expect(fs.files).toEqual(sampleFiles());
    expect(writes.proposal('p1')).toEqual({
      id: 'p1',
      reason: 'untyped_numbers',
      calls: [{ tool: 'log_set', input: set(82.5, 8) }],
    });
  });

  it('proposes 62.5 when the person typed 62', async () => {
    const { writes } = sampleWrites();
    const outcome = await writes.beginTurn('62 for 5', SAMPLE_CTX).call(logSet, set(62.5, 5));
    expect(outcome).toMatchObject({ status: 'proposed', reason: 'untyped_numbers', untyped: [62.5] });
  });

  it.each([
    ['62 for 8', 62, 8, [62]],
    ['62.5 for 5', 62.5, 5, [5]],
    ['62 for 5', 62, 5, [62, 5]],
  ])('asks to confirm, never applies, "62,5 for 8" sent as %s', async (_, load, reps, untyped) => {
    const { fs, writes } = sampleWrites();
    const outcome = await writes.beginTurn('bench 62,5 for 8', SAMPLE_CTX).call(logSet, set(load, reps));
    expect(outcome).toEqual({ status: 'proposed', proposal: 'p1', reason: 'untyped_numbers', untyped });
    expect(fs.files).toEqual(sampleFiles());
  });

  it('proposes "60 for 8" sent as 8 kg for 60 reps, and writes nothing', async () => {
    const { fs, writes } = sampleWrites();
    const outcome = await writes.beginTurn('bench 60 for 8', SAMPLE_CTX).call(logSet, set(8, 60));
    expect(outcome).toEqual({ status: 'proposed', proposal: 'p1', reason: 'swapped_numbers' });
    expect(fs.files).toEqual(sampleFiles());
  });

  it('applies "60 for 8" sent as 60 kg for 8 reps, and a bare "60 8" either way', async () => {
    const { writes } = sampleWrites();
    const turn = (text: string) => writes.beginTurn(text, SAMPLE_CTX);
    expect((await turn('bench 60 for 8').call(logSet, set(60, 8))).status).toBe('applied');
    expect((await turn('bench 60 8').call(logSet, set(8, 60))).status).toBe('applied');
  });

  it('asks first about "1,000", whichever value was sent', async () => {
    const { writes } = sampleWrites();
    const one = await writes.beginTurn('bodyweight 1,000', SAMPLE_CTX).call(setBodyweight, { value: 1000 });
    const two = await writes.beginTurn('bodyweight 1,000', SAMPLE_CTX).call(setBodyweight, { value: 1 });
    expect(one).toMatchObject({ status: 'proposed', reason: 'untyped_numbers', untyped: [1000] });
    expect(two).toMatchObject({ status: 'proposed', reason: 'untyped_numbers', untyped: [1] });
  });

  it('sets no range limits: a typed 400 applies', async () => {
    const { writes } = sampleWrites();
    const outcome = await writes.beginTurn('bodyweight 400', SAMPLE_CTX).call(setBodyweight, { value: 400 });
    expect(outcome.status).toBe('applied');
  });
});

describe('tiers', () => {
  it('proposes a confirm tool even with every number typed, and runs it on Apply', async () => {
    const seed = { ...sampleFiles(), 'athletes/sam/splits/old.md': '# Old\n' };
    const { fs, writes } = sampleWrites(seed);
    const outcome = await writes.beginTurn('delete old', SAMPLE_CTX).call(removeSplit, { file: 'old.md' });
    expect(outcome).toEqual({ status: 'proposed', proposal: 'p1', reason: 'confirm_tier' });
    expect(fs.files['athletes/sam/splits/old.md']).toBe('# Old\n');

    const applied = await writes.apply('p1');
    expect(applied).toEqual({ status: 'applied', action: 'a1', values: [null], files: ['athletes/sam/splits/old.md'] });
    expect(fs.files['athletes/sam/splits/old.md']).toBeUndefined();
    expect(await writes.apply('p1')).toEqual({ status: 'failed', code: 'not_found' });

    expect(await writes.undo('a1')).toEqual({ ok: true, files: ['athletes/sam/splits/old.md'] });
    expect(fs.files).toEqual(seed);
  });

  it('drops a dismissed proposal', async () => {
    const { writes } = sampleWrites();
    await writes.beginTurn('', SAMPLE_CTX).call(removeSplit, { file: 'old.md' });
    writes.dismiss('p1');
    expect(writes.proposal('p1')).toBeUndefined();
  });

  it('keeps a proposal whose Apply failed', async () => {
    const { writes } = sampleWrites();
    await writes.beginTurn('', SAMPLE_CTX).call(removeSplit, { file: 'missing.md' });
    expect(await writes.apply('p1')).toEqual({ status: 'failed', code: 'not_found', call: 0 });
    expect(writes.proposal('p1')).toBeDefined();
  });
});

describe('undo', () => {
  it('restores the file byte for byte', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    const outcome = await writes.beginTurn('80x8', SAMPLE_CTX).call(logSet, set(80, 8));
    expect(outcome.status === 'applied' && outcome.action).toBe('a1');
    expect(await writes.undo('a1')).toEqual({ ok: true, files: [LOG] });
    expect(fs.files).toEqual(seed);
  });

  it('returns stale after another write to the same file, and leaves the file as it is', async () => {
    const { fs, writes } = sampleWrites();
    const turn = writes.beginTurn('80x8 then 80x7', SAMPLE_CTX);
    await turn.call(logSet, set(80, 8));
    await turn.call(logSet, set(80, 7));
    const after = fs.files[LOG];
    expect(await writes.undo('a1')).toEqual({ ok: false, code: 'stale', path: LOG });
    expect(fs.files[LOG]).toBe(after);
    expect((await writes.undo('a2')).ok).toBe(true);
    expect((await writes.undo('a1')).ok).toBe(true);
  });

  it('returns stale after a write from outside the agent', async () => {
    const { fs, writes } = sampleWrites();
    await writes.beginTurn('80x8', SAMPLE_CTX).call(logSet, set(80, 8));
    fs.files[LOG] += 'edited on the phone\n';
    const edited = fs.files[LOG];
    expect(await writes.undo('a1')).toMatchObject({ ok: false, code: 'stale' });
    expect(fs.files[LOG]).toBe(edited);
  });

  it('removes a log the write created', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    expect(seed[LOG]).toBeUndefined();
    await writes.beginTurn('80x8', SAMPLE_CTX).call(logSet, set(80, 8));
    expect(fs.files[LOG]).toBeDefined();
    await writes.undo('a1');
    expect(fs.files).toEqual(seed);
  });
});

describe('write cap', () => {
  it(`turns the call after ${WRITE_CAP} writes, and every one after it, into one proposal`, async () => {
    const { fs, writes } = sampleWrites();
    const turn = writes.beginTurn('80x8', SAMPLE_CTX);
    for (let i = 0; i < WRITE_CAP; i++) expect((await turn.call(logSet, set(80, 8))).status).toBe('applied');
    const logged = fs.files[LOG];
    expect(await turn.call(logSet, set(80, 8))).toEqual({ status: 'proposed', proposal: 'p1', reason: 'write_cap' });
    expect(await turn.call(removeSplit, { file: 'x.md' })).toEqual({
      status: 'proposed',
      proposal: 'p1',
      reason: 'write_cap',
    });
    expect(fs.files[LOG]).toBe(logged);
    expect(writes.proposal('p1')?.calls.map(c => c.tool)).toEqual(['log_set', 'remove_split']);
  });

  it('applies a capped batch as one action with one Undo', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    const first = writes.beginTurn('80x8', SAMPLE_CTX);
    for (let i = 0; i < WRITE_CAP; i++) await first.call(logSet, set(80, 8));
    await first.call(logSet, set(80, 8));
    await first.call(logSet, set(80, 8));
    const beforeApply = fs.files[LOG];
    const applied = await writes.apply('p1');
    expect(applied).toMatchObject({ status: 'applied', values: [{ date: DAY }, { date: DAY }], files: [LOG] });
    const action = applied.status === 'applied' ? applied.action : null;
    expect(await writes.undo(action!)).toEqual({ ok: true, files: [LOG] });
    expect(fs.files[LOG]).toBe(beforeApply);
  });

  it('starts a new card for capped calls after the person applied the last one mid-turn', async () => {
    const { fs, writes } = sampleWrites();
    const turn = writes.beginTurn('80x8 80x7 80x6', SAMPLE_CTX);
    for (let i = 0; i < WRITE_CAP; i++) await turn.call(logSet, set(80, 8));
    await turn.call(logSet, set(80, 7));
    expect((await writes.apply('p1')).status).toBe('applied');
    expect(await turn.call(logSet, set(80, 6))).toEqual({ status: 'proposed', proposal: 'p2', reason: 'write_cap' });
    expect(writes.proposal('p2')?.calls).toEqual([{ tool: 'log_set', input: set(80, 6) }]);
    expect(await turn.call(logSet, set(80, 6))).toMatchObject({ proposal: 'p2' });
    expect((await writes.apply('p2')).status).toBe('applied');
    expect(fs.files[LOG]).toContain('80x7, 80x6, 80x6\n');
  });

  it('starts counting again each turn', async () => {
    const { writes } = sampleWrites();
    const first = writes.beginTurn('80x8', SAMPLE_CTX);
    for (let i = 0; i < WRITE_CAP; i++) await first.call(logSet, set(80, 8));
    expect((await writes.beginTurn('80x8', SAMPLE_CTX).call(logSet, set(80, 8))).status).toBe('applied');
  });
});

describe('failures change nothing', () => {
  it('returns invalid_input without counting or proposing', async () => {
    const { writes } = sampleWrites();
    const outcome = await writes.beginTurn('80x8', SAMPLE_CTX).call(logSet, { exercise: 'Bench Press', load: '80' });
    expect(outcome).toMatchObject({ status: 'failed', code: 'invalid_input' });
    expect(writes.proposal('p1')).toBeUndefined();
  });

  it('reverts what a command wrote before failing with a code', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    const outcome = await writes.beginTurn('', SAMPLE_CTX).call(failsAfterWrite, {});
    expect(outcome).toEqual({ status: 'failed', code: 'refused_format' });
    expect(fs.files).toEqual(seed);
  });

  it('returns crashed when a command throws, and reverts what it wrote', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    const outcome = await writes.beginTurn('', SAMPLE_CTX).call(crashesAfterWrite, {});
    expect(outcome).toEqual({ status: 'failed', code: 'crashed' });
    expect(fs.files).toEqual(seed);
    expect(fs.files[PROFILE]).toBe(seed[PROFILE]);
  });

  it('says partial_write when the file changed before its write could be taken back', async () => {
    const { fs, writes } = sampleWrites();
    const tool = failsAfterOutsideEdit(() => void (fs.files[PROFILE] += 'edited on the phone\n'));
    const outcome = await writes.beginTurn('', SAMPLE_CTX).call(tool, {});
    expect(outcome).toEqual({ status: 'failed', code: 'partial_write', detail: { path: PROFILE } });
    expect(fs.files[PROFILE]).toContain('edited on the phone');
  });

  it('rolls back a whole Apply when one call in it fails', async () => {
    const seed = sampleFiles();
    const { fs, writes } = sampleWrites(seed);
    const turn = writes.beginTurn('80x8', SAMPLE_CTX);
    for (let i = 0; i < WRITE_CAP; i++) await turn.call(logSet, set(80, 8));
    await turn.call(logSet, set(80, 8));
    await turn.call(crashesAfterWrite, {});
    const beforeApply = { ...fs.files };
    expect(await writes.apply('p1')).toEqual({ status: 'failed', code: 'crashed', call: 1 });
    expect(fs.files).toEqual(beforeApply);
  });
});
