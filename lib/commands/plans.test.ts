import { describe, expect, it } from 'vitest';
import { NAMES } from '../../test/store-helpers.ts';
import { createFsStore } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import { movePlan, planSession, removePlan } from './plans.ts';
import { SAMPLE_CTX, runCommand, sampleFiles } from './test-helpers.ts';

const DAY = 'athletes/sam/log/2026-12-11.md';
const AHEAD = 'athletes/sam/log/2026-12-15.md';
const store = (seed: Record<string, string>) => {
  const fs = memoryFs(seed);
  return { fs, store: createFsStore(fs, NAMES) };
};
const withSets = (text: string) => `${text}\n## Actual\n- Cable Curl: 20x10\n`;

describe('plan_session', () => {
  it('writes status planned with the session’s plan, and only that file', async () => {
    const { result, changed } = await runCommand(planSession, { date: '2026-12-15', session: 'push' });
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-15', session: 'Push A' } });
    expect(Object.keys(changed)).toEqual([AHEAD]);
    expect(changed[AHEAD]).toMatch(/^---\ndate: 2026-12-15\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- /);
  });

  it('refuses a date that already has a day, and an unknown session', async () => {
    const taken = await runCommand(planSession, { date: '2026-12-11', session: 'Push A' });
    expect(taken.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    expect(taken.changed).toEqual({});
    const unknown = await runCommand(planSession, { date: '2026-12-15', session: 'Legs' });
    expect(unknown.result).toMatchObject({ ok: false, code: 'not_found' });
    expect((await runCommand(planSession, { date: '15 Dec', session: 'Push A' })).result).toMatchObject({
      code: 'invalid_input',
    });
  });
});

describe('move_plan', () => {
  it('moves the day and keeps the other front matter', async () => {
    const seed = sampleFiles();
    seed[DAY] = seed[DAY]!.replace('status: planned', 'status: planned\nfeel: good');
    const { result, changed } = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-15' }, SAMPLE_CTX, seed);
    expect(result).toMatchObject({ ok: true });
    expect(changed[DAY]).toBeNull();
    expect(changed[AHEAD]).toBe(seed[DAY]!.replace('date: 2026-12-11', 'date: 2026-12-15'));
  });

  it('keeps CRLF line endings', async () => {
    const seed = { ...sampleFiles(), [DAY]: sampleFiles()[DAY]!.replace(/\n/g, '\r\n') };
    const { changed } = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-15' }, SAMPLE_CTX, seed);
    expect(changed[AHEAD]).toBe(seed[DAY]!.replace('date: 2026-12-11', 'date: 2026-12-15'));
    expect(changed[AHEAD]).not.toMatch(/[^\r]\n/);
  });

  it('refuses a day with sets, a taken date and a day with no plan', async () => {
    const seed = { ...sampleFiles(), [DAY]: withSets(sampleFiles()[DAY]!) };
    const sets = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-15' }, SAMPLE_CTX, seed);
    expect(sets.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY } });
    expect(sets.changed).toEqual({});
    const taken = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-08' });
    expect(taken.result).toMatchObject({
      ok: false,
      code: 'already_exists',
      detail: { path: 'athletes/sam/log/2026-12-08.md' },
    });
    const none = await runCommand(movePlan, { from: '2026-12-15', to: '2026-12-16' });
    expect(none.result).toMatchObject({ ok: false, code: 'not_found' });
    expect(none.changed).toEqual({});
  });

  it('refuses when sets were logged elsewhere after the app last read the day', async () => {
    const { fs, store: s } = store(sampleFiles());
    await s.readLogs('sam');
    fs.files[DAY] = withSets(fs.files[DAY]!); // the coach logs a set meanwhile
    expect(await s.movePlan('sam', '2026-12-11', '2026-12-15')).toBe('has_sets');
    expect(fs.files[AHEAD]).toBeUndefined();
    expect(fs.files[DAY]).toContain('Cable Curl: 20x10');
  });

  it('moving a plan onto its own date writes nothing', async () => {
    const { changed, result } = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-11' });
    expect(result).toMatchObject({ ok: true });
    expect(changed).toEqual({});
  });
});

describe('remove_plan', () => {
  it('removes the file when nothing else is in it', async () => {
    const { result, changed } = await runCommand(removePlan, { date: '2026-12-11' });
    expect(result).toMatchObject({ ok: true });
    expect(changed).toEqual({ [DAY]: null });
  });

  it('keeps a day with notes, dropping only the plan', async () => {
    const seed = { ...sampleFiles(), [DAY]: `${sampleFiles()[DAY]}\n## Notes\nSlept badly.\n` };
    const { changed } = await runCommand(removePlan, { date: '2026-12-11' }, SAMPLE_CTX, seed);
    expect(changed[DAY]).toBe(
      '---\ndate: 2026-12-11\nsession: Pull A\nstatus: planned\n---\n\n## Notes\nSlept badly.\n',
    );
  });

  it('makes a day with cardio done, in its own line ending', async () => {
    const day = `${sampleFiles()[DAY]}\n## Cardio\n- Spin 45min\n`.replace(/\n/g, '\r\n');
    const { changed } = await runCommand(removePlan, { date: '2026-12-11' }, SAMPLE_CTX, {
      ...sampleFiles(),
      [DAY]: day,
    });
    expect(changed[DAY]).toBe(
      '---\r\ndate: 2026-12-11\r\nsession: Pull A\r\nstatus: done\r\n---\r\n\r\n## Cardio\r\n- Spin 45min\r\n',
    );
  });

  it('refuses a day with sets or no plan, and a set logged elsewhere in between', async () => {
    const seed = { ...sampleFiles(), [DAY]: withSets(sampleFiles()[DAY]!) };
    const sets = await runCommand(removePlan, { date: '2026-12-11' }, SAMPLE_CTX, seed);
    expect(sets.result).toMatchObject({ ok: false, code: 'already_exists' });
    expect(sets.changed).toEqual({});
    expect((await runCommand(removePlan, { date: '2026-12-15' })).result).toMatchObject({ code: 'not_found' });
    const { fs, store: s } = store(sampleFiles());
    await s.readLogs('sam');
    fs.files[DAY] = withSets(fs.files[DAY]!);
    expect(await s.removePlan('sam', '2026-12-11')).toBe('has_sets');
    expect(fs.files[DAY]).toContain('Cable Curl: 20x10');
  });
});
