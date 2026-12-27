import { describe, expect, it, vi } from 'vitest';
import { NAMES } from '../../test/store-helpers.ts';
import { createFsStore } from '../store/fs-store.ts';
import { memoryFs } from '../store/memory-fs.ts';
import {
  applyBumpMissed,
  makeRoomForActivity,
  changePlanSession,
  movePlan,
  planSession,
  PlanWeeksError,
  planWeeksCommand,
  planWeeksWithUndo,
  removePlan,
  undoPlanWeeks,
} from './plans.ts';
import { SAMPLE_CTX, runCommand, sampleFiles } from './test-helpers.ts';

const DAY = 'athletes/sam/log/2026-12-11.md';
const TODAY = 'athletes/sam/log/2026-12-12.md';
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
    const files = { ...sampleFiles(), [TODAY]: sampleFiles()[DAY]!.replace('2026-12-11', '2026-12-12') };
    const taken = await runCommand(planSession, { date: '2026-12-12', session: 'Push A' }, SAMPLE_CTX, files);
    expect(taken.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: TODAY, reason: 'taken' } });
    expect(taken.changed).toEqual({});
    const unknown = await runCommand(planSession, { date: '2026-12-15', session: 'Legs' });
    expect(unknown.result).toMatchObject({ ok: false, code: 'not_found' });
    expect((await runCommand(planSession, { date: '15 Dec', session: 'Push A' })).result).toMatchObject({
      code: 'invalid_input',
    });
  });
});

describe('plan_session on a day with only activities', () => {
  const cardio =
    '---\ndate: 2026-12-12\nsession: Cardio\nstatus: done\nweight: 80\n---\n\n## Cardio\n- Run 30min\n\n## Notes\nFelt good.\n';

  it('plans it and keeps the cardio, notes and other front matter', async () => {
    const files = { ...sampleFiles(), [TODAY]: cardio };
    const { result, changed } = await runCommand(
      planSession,
      { date: '2026-12-12', session: 'Push A' },
      SAMPLE_CTX,
      files,
    );
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-12', session: 'Push A' } });
    expect(changed[TODAY]).toMatch(/^---\ndate: 2026-12-12\nsession: Push A\nstatus: planned\nweight: 80\n---\n/);
    expect(changed[TODAY]).toContain('## Plan\n- ');
    expect(changed[TODAY]).toContain('## Cardio\n- Run 30min\n');
    expect(changed[TODAY]).toContain('## Notes\nFelt good.');
  });

  it.each(['\n', '\r\n'])('plan then remove gives the day back as it was, line ending %j', async eol => {
    const original = cardio.replace(/\n/g, eol);
    const { fs, store: s } = store({ ...sampleFiles(), [TODAY]: original });
    await s.readLogs('sam');
    expect(
      await s.planSession(
        'sam',
        '2026-12-12',
        '---\ndate: 2026-12-12\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Bench: 3x8\n',
      ),
    ).toMatchObject({ before: original });
    expect(fs.files[TODAY]).toContain('## Plan');
    expect(await s.removePlan('sam', '2026-12-12')).toBe('done');
    expect(fs.files[TODAY]).toBe(original);
  });

  it('still refuses a day with sets', async () => {
    const files = { ...sampleFiles(), [TODAY]: `${cardio}\n## Actual\n- Cable Curl: 20x10\n` };
    const r = await runCommand(planSession, { date: '2026-12-12', session: 'Push A' }, SAMPLE_CTX, files);
    expect(r.result).toMatchObject({ ok: false, code: 'already_exists', detail: { reason: 'taken' } });
    expect(r.changed).toEqual({});
  });
});

describe('plan_session rules', () => {
  it('refuses a date before today, allows today', async () => {
    const before = await runCommand(planSession, { date: '2026-12-11', session: 'Push A' });
    expect(before.result).toMatchObject({ ok: false, code: 'invalid_input', detail: { reason: 'past' } });
    expect(before.changed).toEqual({});
    expect((await runCommand(planSession, { date: '2026-12-12', session: 'Push A' })).result).toMatchObject({
      ok: true,
    });
  });

  it('never plans a session with no exercises, and does not offer it', async () => {
    const files = sampleFiles();
    const md = files['athletes/sam/program.md']!.replace('## Deload rules', '### Rest\nJust walk.\n\n## Deload rules');
    const r = await runCommand(planSession, { date: '2026-12-15', session: 'Rest' }, SAMPLE_CTX, {
      ...files,
      'athletes/sam/program.md': md,
    });
    expect(r.result).toMatchObject({ ok: false, code: 'not_found', detail: { candidates: ['Pull A', 'Push A'] } });
    expect(r.changed).toEqual({});
  });

  it('asks which one when the name fits two sessions', async () => {
    const { result, changed } = await runCommand(planSession, { date: '2026-12-15', session: 'a' });
    expect(result).toMatchObject({ ok: false, code: 'ambiguous', detail: { candidates: ['Pull A', 'Push A'] } });
    expect(changed).toEqual({});
  });

  it.each(['paused', 'ended'])('refuses a %s program', async status => {
    const files = sampleFiles();
    const md = files['athletes/sam/program.md']!.replace('## Meta\n', `## Meta\n- status: ${status}\n`);
    const r = await runCommand(planSession, { date: '2026-12-15', session: 'Push A' }, SAMPLE_CTX, {
      ...files,
      'athletes/sam/program.md': md,
    });
    expect(r.result).toMatchObject({ ok: false, code: 'not_found', detail: { reason: 'program_not_active' } });
    expect(r.changed).toEqual({});
  });
});

describe('move_plan', () => {
  it('moves a plan from a past day to today or later', async () => {
    for (const to of ['2026-12-12', '2026-12-20']) {
      const { result, changed } = await runCommand(movePlan, { from: '2026-12-11', to });
      expect(result).toMatchObject({ ok: true, value: { from: '2026-12-11', to } });
      expect(Object.keys(changed).sort()).toEqual([DAY, `athletes/sam/log/${to}.md`]);
    }
  });

  it('refuses a day with cardio or notes, so they stay on their date', async () => {
    for (const extra of ['## Cardio\n- Spin 45min\n', '## Notes\nSlept badly.\n']) {
      const seed = { ...sampleFiles(), [DAY]: `${sampleFiles()[DAY]}\n${extra}` };
      const r = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-15' }, SAMPLE_CTX, seed);
      expect(r.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY, reason: 'has_other' } });
      expect(r.changed).toEqual({});
    }
  });

  it('refuses a target before today', async () => {
    const r = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-10' });
    expect(r.result).toMatchObject({ ok: false, code: 'invalid_input', detail: { reason: 'past' } });
    expect(r.changed).toEqual({});
  });

  it('two opposite moves at once finish without deadlock and lose nothing', async () => {
    const seed = { ...sampleFiles(), [AHEAD]: sampleFiles()[DAY]!.replace('2026-12-11', '2026-12-15') };
    const { fs, store: s } = store(seed);
    const both = await Promise.all([
      s.movePlan('sam', '2026-12-11', '2026-12-15'),
      s.movePlan('sam', '2026-12-15', '2026-12-11'),
    ]);
    expect(both).toEqual(['exists', 'exists']); // each target is the other's day: nothing moves, nothing is lost
    expect([DAY, AHEAD].filter(p => fs.files[p])).toHaveLength(2);
  });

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
    expect(sets.result).toMatchObject({ ok: false, code: 'already_exists', detail: { path: DAY, reason: 'has_sets' } });
    expect(sets.changed).toEqual({});
    const day15 = { ...sampleFiles(), [AHEAD]: sampleFiles()[DAY]!.replace('2026-12-11', '2026-12-15') };
    const taken = await runCommand(movePlan, { from: '2026-12-11', to: '2026-12-15' }, SAMPLE_CTX, day15);
    expect(taken.result).toMatchObject({
      ok: false,
      code: 'already_exists',
      detail: { path: AHEAD },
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
    const seed = { ...sampleFiles(), [AHEAD]: sampleFiles()[DAY]!.replace('2026-12-11', '2026-12-15') };
    const { changed, result } = await runCommand(movePlan, { from: '2026-12-15', to: '2026-12-15' }, SAMPLE_CTX, seed);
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
      '---\ndate: 2026-12-11\nsession: Pull A\nstatus: skipped\n---\n\n## Notes\nSlept badly.\n',
    );
  });

  it('makes a day with cardio done, in its own line ending', async () => {
    const day = `${sampleFiles()[DAY]}\n## Cardio\n- Spin 45min\n`.replace(/\n/g, '\r\n');
    const { changed } = await runCommand(removePlan, { date: '2026-12-11' }, SAMPLE_CTX, {
      ...sampleFiles(),
      [DAY]: day,
    });
    expect(changed[DAY]).toBe(
      '---\r\ndate: 2026-12-11\r\nsession: Cardio\r\nstatus: done\r\n---\r\n\r\n## Cardio\r\n- Spin 45min\r\n',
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

describe('store.takePlan', () => {
  const planned = sampleFiles()[DAY]!.replace('2026-12-11', '2026-12-15').replace('status: done', 'status: planned');

  it('removes the plan and hands back the whole file, so planSession can restore it exactly', async () => {
    const { store: st, fs } = store({ [AHEAD]: planned });
    const taken = await st.takePlan('sam', '2026-12-15');
    expect(taken).toEqual({ change: 'done', restore: planned });
    expect(await fs.exists(AHEAD)).toBe(false);
    expect(await st.planSession('sam', '2026-12-15', taken.restore!)).toMatchObject({ before: null });
    expect(await fs.readText(AHEAD)).toBe(planned);
  });

  it('keeps the file for a day with cardio or notes, and then has nothing to restore', async () => {
    const { store: st, fs } = store({ [AHEAD]: `${planned}\n## Cardio\n- Spin 45min\n` });
    const taken = await st.takePlan('sam', '2026-12-15');
    expect(taken).toEqual({ change: 'done', restore: null });
    expect(await fs.exists(AHEAD)).toBe(true);
    expect(await fs.readText(AHEAD)).not.toContain('## Plan');
  });

  it('refuses a day with no plan or with sets, writes nothing and restores nothing', async () => {
    const { store: st, fs } = store({ [DAY]: withSets(planned) });
    expect(await st.takePlan('sam', '2026-12-20')).toEqual({ change: 'no_plan', restore: null });
    expect(await st.takePlan('sam', '2026-12-11')).toEqual({ change: 'has_sets', restore: null });
    expect(await fs.exists(DAY)).toBe(true);
  });

  it('is what removePlan does: the same change, the same file', async () => {
    const a = store({ [AHEAD]: planned });
    const b = store({ [AHEAD]: planned });
    expect(await a.store.removePlan('sam', '2026-12-15')).toBe((await b.store.takePlan('sam', '2026-12-15')).change);
    expect(await a.fs.exists(AHEAD)).toBe(await b.fs.exists(AHEAD));
  });
});

describe('change_plan_session', () => {
  const planned = (extra = '') =>
    `---\ndate: 2026-12-15\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n${extra}`;
  const ahead = (extra = '') => ({ ...sampleFiles(), [AHEAD]: planned(extra) });

  it('changes only session: and ## Plan; cardio, notes and other front matter stay byte for byte', async () => {
    const seed = ahead('\n## Cardio\n- Spin 45min\n\n## Notes\nSlept badly.\n');
    seed[AHEAD] = seed[AHEAD]!.replace('status: planned', 'status: planned\nfeel: good');
    const { result, changed } = await runCommand(
      changePlanSession,
      { date: '2026-12-15', session: 'Pull A' },
      SAMPLE_CTX,
      seed,
    );
    expect(result).toMatchObject({ ok: true, value: { date: '2026-12-15', session: 'Pull A' } });
    expect(Object.keys(changed)).toEqual([AHEAD]);
    const next = changed[AHEAD]!;
    expect(next).toContain('session: Pull A');
    expect(next).toContain('feel: good');
    expect(next).toContain('date: 2026-12-15');
    expect(next).toContain('## Cardio\n- Spin 45min\n\n## Notes\nSlept badly.\n');
    expect(next).not.toMatch(/Push A/);
  });

  it('refuses a day with sets, a day with no plan, an unknown session and a past date', async () => {
    const sets = await runCommand(changePlanSession, { date: '2026-12-15', session: 'Pull A' }, SAMPLE_CTX, {
      ...sampleFiles(),
      [AHEAD]: withSets(planned()),
    });
    expect(sets.result).toMatchObject({ ok: false, code: 'already_exists', detail: { reason: 'has_sets' } });
    expect(sets.changed).toEqual({});
    const none = await runCommand(changePlanSession, { date: '2026-12-20', session: 'Pull A' });
    expect(none.result).toMatchObject({ ok: false, code: 'not_found' });
    const unknown = await runCommand(changePlanSession, { date: '2026-12-15', session: 'Legs' }, SAMPLE_CTX, ahead());
    expect(unknown.result).toMatchObject({ ok: false, code: 'not_found' });
    expect(unknown.changed).toEqual({});
    const past = await runCommand(changePlanSession, { date: '2026-12-10', session: 'Pull A' });
    expect(past.result).toMatchObject({ ok: false, code: 'invalid_input', detail: { reason: 'past' } });
  });

  it('refuses when sets were logged elsewhere after the app last read the day', async () => {
    const { fs, store: s } = store(ahead());
    await s.readLogs('sam');
    fs.files[AHEAD] = withSets(fs.files[AHEAD]!);
    const text = '---\nsession: Pull A\n---\n\n## Plan\n- X: 3x8\n';
    expect(await s.changePlan('sam', '2026-12-15', text)).toEqual({ change: 'has_sets', previous: null });
    expect(fs.files[AHEAD]).toContain('Cable Curl: 20x10');
    expect(fs.files[AHEAD]).not.toContain('Pull A');
  });

  it('the same session writes nothing, so a plan the coach wrote stays', async () => {
    const { result, changed } = await runCommand(
      changePlanSession,
      { date: '2026-12-15', session: 'Push A' },
      SAMPLE_CTX,
      ahead(),
    );
    expect(result).toMatchObject({ ok: true, value: { session: 'Push A' } });
    expect(changed).toEqual({});
  });

  it('refuses as stale when the day has another session than the one expected, and writes nothing', async () => {
    const r = await runCommand(
      changePlanSession,
      { date: '2026-12-15', session: 'Pull A', expected: 'Legs' },
      SAMPLE_CTX,
      ahead(),
    );
    expect(r.result).toMatchObject({ ok: false, code: 'stale', detail: { path: AHEAD } });
    expect(r.changed).toEqual({});
    const fine = await runCommand(
      changePlanSession,
      { date: '2026-12-15', session: 'Pull A', expected: 'Push A' },
      SAMPLE_CTX,
      ahead(),
    );
    expect(fine.result).toMatchObject({ ok: true });
  });

  it('hands back the previous text, and writing it back with the new session expected restores the bytes', async () => {
    const { fs, store: s } = store(ahead('\n## Notes\nSlept badly.\n'));
    const before = fs.files[AHEAD]!;
    const text = '---\ndate: 2026-12-15\nsession: Pull A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 25 x 10\n';
    const done = await s.changePlan('sam', '2026-12-15', text, 'Push A');
    expect(done).toEqual({ change: 'done', previous: before });
    expect(fs.files[AHEAD]).toContain('session: Pull A');
    expect((await s.changePlan('sam', '2026-12-15', done.previous!, 'Legs')).change).toBe('stale');
    expect((await s.changePlan('sam', '2026-12-15', done.previous!, 'Pull A')).change).toBe('done');
    expect(fs.files[AHEAD]).toBe(before);
  });
});

describe('applyBumpMissed', () => {
  const plan = (date: string, session: string) =>
    `---\ndate: ${date}\nsession: ${session}\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n`;
  // The sample's own planned day is 2026-12-11: on that day it is today's, not a missed one.
  const CTX = { ...SAMPLE_CTX, today: '2026-12-11' };
  const path = (date: string) => `athletes/sam/log/${date}.md`;

  it('moves the missed plan and every later one along, and writes nothing else', async () => {
    const seed = {
      ...sampleFiles(),
      [path('2026-12-10')]: plan('2026-12-10', 'Push A'),
      [path('2026-12-14')]: plan('2026-12-14', 'Pull A'),
    };
    const fs = memoryFs(seed);
    const moved = await applyBumpMissed(createFsStore(fs, NAMES), CTX);
    expect(moved).toEqual([
      { from: '2026-12-14', to: '2026-12-15' },
      { from: '2026-12-10', to: '2026-12-14' },
    ]);
    expect(fs.files[path('2026-12-10')]).toBeUndefined();
    expect(fs.files[path('2026-12-14')]).toBe(plan('2026-12-14', 'Push A'));
    expect(fs.files[path('2026-12-15')]).toBe(plan('2026-12-15', 'Pull A'));
    expect(await applyBumpMissed(createFsStore(fs, NAMES), CTX)).toEqual([]);
  });

  it('a past plan with a Cardio line without a dash stays put, and plans ahead are not shifted again and again', async () => {
    const held = `${plan('2026-12-10', 'Push A')}\n## Cardio\nRun 30 min\n`;
    const seed = { ...sampleFiles(), [path('2026-12-10')]: held, [path('2026-12-14')]: plan('2026-12-14', 'Pull A') };
    const fs = memoryFs(seed);
    for (let i = 0; i < 2; i++) expect(await applyBumpMissed(createFsStore(fs, NAMES), CTX)).toEqual([]);
    expect(fs.files[path('2026-12-10')]).toBe(held);
    expect(fs.files[path('2026-12-14')]).toBe(plan('2026-12-14', 'Pull A'));
  });

  it('asks nothing and writes nothing when no plan was missed', async () => {
    const fs = memoryFs(sampleFiles());
    expect(await applyBumpMissed(createFsStore(fs, NAMES), CTX)).toEqual([]);
    expect(fs.files).toEqual(sampleFiles());
  });

  it('stops at a refusal and keeps what already moved', async () => {
    const seed = {
      ...sampleFiles(),
      [path('2026-12-10')]: plan('2026-12-10', 'Push A'),
      [path('2026-12-14')]: plan('2026-12-14', 'Pull A'),
    };
    const fs = memoryFs(seed);
    const s = createFsStore(fs, NAMES);
    vi.spyOn(s, 'movePlan').mockResolvedValueOnce('done').mockResolvedValueOnce('has_sets');
    expect(await applyBumpMissed(s, CTX)).toEqual([{ from: '2026-12-14', to: '2026-12-15' }]);
  });
});

describe('makeRoomForActivity (#572)', () => {
  const plan = (date: string, session: string) =>
    `---\ndate: ${date}\nsession: ${session}\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10\n`;
  const CTX = { ...SAMPLE_CTX, today: '2026-12-11' };
  const path = (date: string) => `athletes/sam/log/${date}.md`;

  it('moves the plan on the day and every later one along, and frees the day', async () => {
    const fs = memoryFs({
      ...sampleFiles(),
      [path('2026-12-13')]: plan('2026-12-13', 'Push A'),
      [path('2026-12-14')]: plan('2026-12-14', 'Pull A'),
    });
    const room = await makeRoomForActivity(createFsStore(fs, NAMES), CTX, '2026-12-13');
    expect(room).toEqual({
      ok: true,
      moves: [
        { from: '2026-12-14', to: '2026-12-15' },
        { from: '2026-12-13', to: '2026-12-14' },
      ],
    });
    expect(fs.files[path('2026-12-13')]).toBeUndefined();
    expect(fs.files[path('2026-12-14')]).toBe(plan('2026-12-14', 'Push A'));
    expect(fs.files[path('2026-12-15')]).toBe(plan('2026-12-15', 'Pull A'));
  });

  it('does nothing for a day without a plan', async () => {
    const fs = memoryFs({ ...sampleFiles(), [path('2026-12-14')]: plan('2026-12-14', 'Pull A') });
    const before = { ...fs.files };
    expect(await makeRoomForActivity(createFsStore(fs, NAMES), CTX, '2026-12-13')).toEqual({ ok: true, moves: [] });
    expect(fs.files).toEqual(before);
  });

  it('stops at a refusal and reports it, with what moved so far', async () => {
    const withSetsLater = `${plan('2026-12-14', 'Pull A')}\n## Actual\n- Cable Curl: 20x10\n`;
    const fs = memoryFs({
      ...sampleFiles(),
      [path('2026-12-13')]: plan('2026-12-13', 'Push A'),
      [path('2026-12-15')]: plan('2026-12-15', 'Legs A'),
    });
    const s = createFsStore(fs, NAMES);
    const spy = vi.spyOn(s, 'movePlan').mockResolvedValueOnce('done').mockResolvedValueOnce('has_sets');
    fs.files[path('2026-12-14')] = withSetsLater;
    const room = await makeRoomForActivity(s, CTX, '2026-12-13');
    expect(room).toMatchObject({ ok: false, moves: [{ from: '2026-12-15' }] });
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('plan_weeks', () => {
  const path = (date: string) => `athletes/sam/log/${date}.md`;
  // 2026-12-14 is a Monday. Sample's rotation is Push A → Pull A, and nothing is done yet that week.
  const input = { weekdays: [1, 4], weeks: 2 as const, start: '2026-12-14', session: 'push' };
  const DATES = ['2026-12-14', '2026-12-17', '2026-12-21', '2026-12-24'];

  it('writes each day as plan_session does, and only those files', async () => {
    const { result, changed } = await runCommand(planWeeksCommand, input);
    expect(result).toMatchObject({ ok: true, value: { skipped: [] } });
    expect(Object.keys(changed).sort()).toEqual(DATES.map(path));
    const single = await runCommand(planSession, { date: DATES[0], session: 'Push A' });
    expect(changed[path(DATES[0]!)]).toBe(single.changed[path(DATES[0]!)]);
    expect(changed[path(DATES[1]!)]).toContain('session: Pull A');
    expect(changed[path(DATES[2]!)]).toContain('session: Push A');
  });

  it('skips a day with a plan, leaving it as it is, and plans over a day with only activities', async () => {
    const cardio = `---\ndate: ${DATES[1]}\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min\n`;
    const taken = sampleFiles()[DAY]!.replace('2026-12-11', DATES[0]!);
    const seed = { ...sampleFiles(), [path(DATES[0]!)]: taken, [path(DATES[1]!)]: cardio };
    const { result, changed } = await runCommand(planWeeksCommand, input, SAMPLE_CTX, seed);
    expect(result).toMatchObject({ ok: true, value: { skipped: [DATES[0]] } });
    expect(Object.keys(changed).sort()).toEqual(DATES.slice(1).map(path));
    expect(changed[path(DATES[1]!)]).toContain('session: Push A');
    expect(changed[path(DATES[1]!)]).toContain('## Cardio\n- Run 30min');
  });

  it('refuses a past start, a paused split, an unknown session and input out of range', async () => {
    const early = await runCommand(planWeeksCommand, { ...input, start: '2026-12-11' });
    expect(early.result).toMatchObject({ ok: false, code: 'invalid_input', detail: { reason: 'past' } });
    const files = sampleFiles();
    const md = files['athletes/sam/program.md']!.replace('## Meta\n', '## Meta\n- status: paused\n');
    const paused = await runCommand(planWeeksCommand, input, SAMPLE_CTX, { ...files, 'athletes/sam/program.md': md });
    expect(paused.result).toMatchObject({ ok: false, detail: { reason: 'program_not_active' } });
    const unknown = await runCommand(planWeeksCommand, { ...input, session: 'Legs' });
    expect(unknown.result).toMatchObject({ ok: false, code: 'not_found' });
    for (const bad of [{ weekdays: [] }, { weekdays: [0] }, { weeks: 8 }]) {
      const r = await runCommand(planWeeksCommand, { ...input, ...bad });
      expect(r.result).toMatchObject({ ok: false, code: 'invalid_input' });
      expect(r.changed).toEqual({});
    }
    for (const r of [early, paused, unknown]) expect(r.changed).toEqual({});
  });

  it('stops at a day taken meanwhile and reports what was written', async () => {
    const { fs, store: s } = store(sampleFiles());
    const real = s.planSession.bind(s);
    vi.spyOn(s, 'planSession').mockImplementation(async (athlete, date, text) =>
      date === DATES[2] ? false : real(athlete, date, text),
    );
    const { outcome, written } = await planWeeksWithUndo(s, SAMPLE_CTX, input);
    expect(outcome).toMatchObject({ ok: false, code: 'already_exists', detail: { path: path(DATES[2]!) } });
    expect(written.map(w => w.date)).toEqual(DATES.slice(0, 2));
    expect(fs.files[path(DATES[3]!)]).toBeUndefined();
  });

  it('undo gives the folder back, keeping a day’s activities', async () => {
    const cardio = `---\ndate: ${DATES[1]}\nsession: Cardio\nstatus: done\n---\n\n## Cardio\n- Run 30min\n`;
    const seed = { ...sampleFiles(), [path(DATES[1]!)]: cardio };
    const { fs, store: s } = store(seed);
    const { written } = await planWeeksWithUndo(s, SAMPLE_CTX, input);
    expect(await undoPlanWeeks(s, SAMPLE_CTX, written)).toEqual({
      removed: [...DATES].reverse(),
      left: [],
      failed: [],
    });
    expect(fs.files).toEqual(seed);
  });

  it('undo leaves every day changed since in any way, also one changed while it runs', async () => {
    const { fs, store: s } = store(sampleFiles());
    const { written } = await planWeeksWithUndo(s, SAMPLE_CTX, input);
    const edits = [
      withSets(fs.files[path(DATES[0]!)]!),
      `${fs.files[path(DATES[1]!)]}Warm up the elbow first\n`,
      fs.files[path(DATES[2]!)]!.replace('status: planned', 'status: skipped'),
    ];
    edits.slice(1).forEach((text, i) => (fs.files[path(DATES[i + 1]!)] = text));
    const remove = fs.remove.bind(fs);
    vi.spyOn(fs, 'remove').mockImplementationOnce(async p => {
      fs.files[path(DATES[0]!)] = edits[0]!; // changed while the last day is being removed
      await remove(p);
    });
    const undone = await undoPlanWeeks(s, SAMPLE_CTX, written);
    expect(undone).toEqual({ removed: [DATES[3]], left: [DATES[2], DATES[1], DATES[0]], failed: [] });
    expect(DATES.slice(0, 3).map(d => fs.files[path(d)])).toEqual(edits);
  });

  it('a write that throws partway still says what was written, so it can be undone', async () => {
    const { fs, store: s } = store(sampleFiles());
    const real = s.planSession.bind(s);
    vi.spyOn(s, 'planSession').mockImplementation(async (athlete, date, text) => {
      if (date === DATES[2]) throw new Error('disk');
      return real(athlete, date, text);
    });
    const error = await planWeeksWithUndo(s, SAMPLE_CTX, input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PlanWeeksError);
    await undoPlanWeeks(s, SAMPLE_CTX, (error as InstanceType<typeof PlanWeeksError>).written);
    expect(fs.files).toEqual(sampleFiles());
  });

  it('never overwrites a hand-written plan on a day with activities', async () => {
    const physio = `---\ndate: ${DATES[0]}\nsession: Mobility\nstatus: planned\n---\n\n## Plan\nPhysio, 20 min\n\n## Cardio\n- Run 30min\n`;
    const seed = { ...sampleFiles(), [path(DATES[0]!)]: physio };
    const { result, changed } = await runCommand(planWeeksCommand, input, SAMPLE_CTX, seed);
    expect(result).toMatchObject({ ok: true, value: { skipped: [DATES[0]] } });
    expect(changed[path(DATES[0]!)]).toBeUndefined();
    const single = await runCommand(planSession, { date: DATES[0], session: 'Push A' }, SAMPLE_CTX, seed);
    expect(single.result).toMatchObject({ ok: false, code: 'already_exists' });
  });
});
