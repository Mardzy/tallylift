// Warm-up sets (#971): their own `## Warmup` section, which nothing counts and the coach ignores.
import { describe, expect, it } from 'vitest';
import { parseLog } from '../lib/parse-log.ts';
import { buildSession } from '../lib/session.ts';
import { combineNewDay, mergeProblem } from '../lib/store/sync-guards.ts';
import { storeOver } from './store-helpers.ts';

const PATH = 'athletes/sam/log/2026-12-01.md';
const DAY = '---\ndate: 2026-12-01\nsession: Pull A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 20 x 10, 20 x 10\n';
const WARMED = `${DAY}\n## Warmup\n- Cable Curl: 10x5\n`;
const PATHS = { '.coach.json': '{"default_athlete":"sam"}' };

const over = (day = DAY) => storeOver({ ...PATHS, [PATH]: day });
const read = (s: ReturnType<typeof over>) => s.fs.readText(PATH);

describe('warm-up sets', () => {
  it('adds a section after the plan, extends the line, and leaves the status', async () => {
    const s = over();
    await s.store.appendWarmup('sam', '2026-12-01', 'Cable Curl', '10', '5');
    expect(await read(s)).toBe(WARMED);
    await s.store.appendWarmup('sam', '2026-12-01', 'Cable Curl', '15', '3');
    expect(await read(s)).toBe(`${DAY}\n## Warmup\n- Cable Curl: 10x5, 15x3\n`);
  });

  it('goes before the working sets, and a working set is still added to Actual', async () => {
    const s = over(`${DAY}\n## Actual\n- Cable Curl: 20x10\n`);
    await s.store.appendWarmup('sam', '2026-12-01', 'Cable Curl', '10', '5');
    await s.store.appendSet('sam', '2026-12-01', 'Cable Curl', '20', '9');
    expect(await read(s)).toContain('## Warmup\n- Cable Curl: 10x5\n\n## Actual\n- Cable Curl: 20x10, 20x9\n');
  });

  it('is shown apart from the working sets and counts toward none of them', () => {
    const log = parseLog(WARMED);
    expect(log.actual).toEqual([]);
    const [row] = buildSession({ '2026-12-01': log }, {}, '2026-12-01').rows;
    expect(row).toMatchObject({ warmups: ['10 × 5'], did: null });
    // Nor is it a "last time" for a later day.
    const later = parseLog(DAY.replace('2026-12-01', '2026-12-08'));
    const next = buildSession({ '2026-12-01': log, '2026-12-08': later }, {}, '2026-12-08');
    expect(next.rows[0]?.previous).toEqual([]);
  });

  it('is edited and deleted, and the last one takes the section with it', async () => {
    const s = over(WARMED);
    await s.store.updateWarmup('sam', '2026-12-01', 'Cable Curl', 0, { load: '12.5', reps: '5' });
    expect(await read(s)).toContain('- Cable Curl: 12.5x5\n');
    await s.store.updateWarmup('sam', '2026-12-01', 'Cable Curl', 0, null);
    expect(await read(s)).toBe(DAY);
  });

  it('refuses an edit of a warm-up that changed meanwhile', async () => {
    const s = over(WARMED);
    const stale = { load: '99', reps: '5' };
    await expect(s.store.updateWarmup('sam', '2026-12-01', 'Cable Curl', 0, null, stale)).rejects.toThrow('changed');
    expect(await read(s)).toBe(WARMED);
  });

  it('keeps the plan on its date, and survives taking the plan off', async () => {
    const s = over(WARMED);
    expect(await s.store.movePlan('sam', '2026-12-01', '2026-12-09')).toBe('has_other');
    expect(await s.store.removePlan('sam', '2026-12-01')).toBe('done');
    expect(await read(s)).toContain('## Warmup\n- Cable Curl: 10x5');
    expect(await read(s)).toContain('status: skipped');
  });

  it('does not pin a plan whose Warmup section is only free text', async () => {
    const s = over(`${DAY}\n## Warmup\n- Bike 5 minutes\n`);
    expect(await s.store.movePlan('sam', '2026-12-01', '2026-12-09')).toBe('done');
  });

  it('is not called doubled when two devices warm up different exercises', () => {
    const other = `${DAY}\n## Warmup\n- Lat Pulldown: 30x5\n`;
    const both = `${WARMED}- Lat Pulldown: 30x5\n`;
    expect(mergeProblem(PATH, WARMED, other, both)).toBeNull();
  });

  it('is never dropped or doubled by combining two devices', () => {
    expect(combineNewDay(PATH, WARMED, DAY)).toBeNull();
    const twice = `${WARMED}- Cable Curl: 10x5\n`;
    expect(mergeProblem(PATH, WARMED, WARMED, twice)).toMatch('warm-up');
  });
});
