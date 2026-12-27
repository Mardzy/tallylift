import { EMPTY_PROFILE, serializeProfile, setProfile } from '../lib/profile.ts';
import { describe, expect, it } from 'vitest';
import { startedHistory } from '../lib/active.ts';
import { parseLog } from '../lib/parse-log.ts';
import { merge3 } from '../lib/store/merge3.ts';
import { combineNewDay, damage, lostSets, mergeProblem } from '../lib/store/sync-guards.ts';

const DAY = 'athletes/me/log/2026-12-14.md';
const HEAD = '---\ndate: 2026-12-14\nsession: Push\nstatus: done\n---\n\n';

describe('damage', () => {
  it('accepts what the coach and the app write', () => {
    expect(
      damage(
        DAY,
        `${HEAD}## Actual\n- Bench: 80x5, 80x5 @8, 100x5x3 — paused\n- Dips: BW+10x8, BW x 12 (miss: 5th rep)\n`,
      ),
    ).toBeNull();
    expect(damage(DAY, `${HEAD}## Plan\n- Bench: 80 x 9+, AMRAP\n\n## Actual\n`)).toBeNull();
    expect(damage('athletes/me/program.md', '# Program\n')).toBeNull();
  });
  it('finds empty, cut-short and unreadable files', () => {
    expect(damage(DAY, '  \n')).toMatch(/empty/);
    expect(damage(DAY, '---\ndate: 2026-12-14\nsess')).toMatch(/header isn't closed/);
    expect(damage(DAY, `${HEAD}## Actual\n- Bench: 80x5, 80x`)).toMatch(/can't be read \("80x"\)/);
    expect(damage(DAY, HEAD.replace('done', 'don'))).toMatch(/status "don"/);
    expect(damage('exercises.app.json', '{"a": ')).toMatch(/JSON/);
  });
});

describe('lostSets', () => {
  it('only on a finished day', () => {
    const two = `${HEAD}## Actual\n- Bench: 80x5, 80x5\n`;
    expect(lostSets(DAY, two, two.replace(', 80x5', ''))).toMatch(/removes 1 logged set/);
    expect(lostSets(DAY, two.replace('done', 'planned'), two.replace(', 80x5', ''))).toBeNull();
    expect(lostSets(DAY, two, `${two}- Row: 60x8\n`)).toBeNull();
  });
});

describe('mergeProblem', () => {
  const base = `${HEAD}## Actual\n`;
  it('catches an exercise on two lines, sets counted twice and a done day with nothing', () => {
    expect(
      mergeProblem(
        DAY,
        `${base}- Bench: 80x5\n`,
        `${base}- Bench: 80x5, 80x5\n`,
        `${base}- Bench: 80x5, 80x5\n- Bench: 80x5\n`,
      ),
    ).toMatch(/Bench on two lines/);
    expect(
      mergeProblem(DAY, `${base}- Bench: 80x5\n`, `${base}- Row: 60x8\n`, `${base}- Row: 60x8\n- Bench: 80x5\n`),
    ).toBeNull();
    expect(mergeProblem(DAY, base, base, base)).toMatch(/nothing logged/);
    expect(mergeProblem(DAY, base, base, `${base}\n## Cardio\n- Bike 20 min\n`)).toBeNull();
  });
});

describe('combineNewDay', () => {
  const plan =
    '---\ndate: 2026-12-14\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Bench: 80 x 5\n\n## Actual\n\n## Notes\nCoach: go easy.\n';
  it("puts sets logged here under GitHub's plan, before its notes", () => {
    expect(combineNewDay(DAY, `${HEAD}## Actual\n- Bench: 80x5\n`, plan)).toBe(
      plan.replace('planned', 'done').replace('## Actual\n\n', '## Actual\n- Bench: 80x5\n\n'),
    );
  });
  it("adds an Actual section and a status when GitHub's day has none", () => {
    const bare = '---\ndate: 2026-12-14\nsession: Push\n---\n\n## Plan\n- Bench: 80 x 5\n';
    expect(combineNewDay(DAY, `${HEAD}## Actual\n- Bench: 80x5\n`, bare)).toBe(
      '---\ndate: 2026-12-14\nsession: Push\nstatus: done\n---\n\n## Plan\n- Bench: 80 x 5\n\n## Actual\n- Bench: 80x5\n',
    );
  });
  it("takes GitHub's day when this one has no sets, and gives up when both do", () => {
    expect(combineNewDay(DAY, `${HEAD}## Plan\n- Row: 60 x 8\n`, plan)).toBe(plan);
    expect(combineNewDay(DAY, `${HEAD}## Actual\n- Bench: 80x5\n`, `${HEAD}## Actual\n- Row: 60x8\n`)).toBeNull();
    expect(
      combineNewDay(
        DAY,
        `${HEAD}## Actual\n- Bench: 80x5\n\n## Cardio\n- Bike 20 min\n`,
        plan.replace('## Notes\nCoach: go easy.\n', ''),
      ),
    ).toBeNull();
  });
  it("never drops one side's activities: both cardio-only days with different lines ask the person", () => {
    const cardio = (line: string) => `${HEAD.replace('Push', 'Cardio')}## Cardio\n${line}\n`;
    expect(combineNewDay(DAY, cardio('- Spin 45min'), cardio('- Run 30min'))).toBeNull();
    expect(combineNewDay(DAY, cardio('- Run 30min'), cardio('- Run 30min'))).toBe(cardio('- Run 30min'));
  });
  it('does not replace a plan here with a cardio-only day from GitHub', () => {
    const cardioOnly = `${HEAD.replace('Push', 'Cardio')}## Cardio\n- Run 30min\n`;
    expect(combineNewDay(DAY, `${HEAD}## Plan\n- Bench: 80 x 5\n`, cardioOnly)).toBeNull();
  });
  it('keeps the lifted session name when GitHub has a cardio-only day for the same date', () => {
    const run = `${HEAD.replace('Push', 'Cardio')}## Cardio\n- Run 30min\n`;
    const out = combineNewDay(DAY, `${HEAD}## Actual\n- Bench: 80x5\n`, run);
    expect(out).toContain('session: Push');
    expect(out).toContain('- Run 30min');
    expect(out).toContain('- Bench: 80x5');
    expect(startedHistory({ '2026-12-14': parseLog(out ?? '') })).toEqual(['Push']);
  });
  it('asks when sets and one activity are here and a different activity is on GitHub', () => {
    const mine = `${HEAD}## Actual\n- Bench: 80x5\n\n## Cardio\n- Spin 45min\n`;
    const theirs = `${HEAD.replace('Push', 'Cardio')}## Cardio\n- Run 30min\n`;
    expect(combineNewDay(DAY, mine, theirs)).toBeNull();
    expect(combineNewDay(DAY, mine, theirs.replace('Run 30min', 'Spin 45min'))).toContain('- Bench: 80x5');
  });
});

describe('merged profile.md (#919)', () => {
  const path = 'athletes/me/profile.md';
  const profile = (...weights: [string, number][]) =>
    serializeProfile({ ...EMPTY_PROFILE, weights: weights.map(([date, kg]) => ({ date, kg })) });
  const base = profile(['2026-12-01', 80]);

  it('asks when both devices weighed in on one date', () => {
    const mine = profile(['2026-12-02', 81], ['2026-12-01', 80]);
    const theirs = profile(['2026-12-02', 82], ['2026-12-01', 80]);
    const merged = profile(['2026-12-02', 81], ['2026-12-02', 82], ['2026-12-01', 80]);
    expect(mergeProblem(path, mine, theirs, merged)).toMatch(/two bodyweights on one date/);
  });

  it('lets different dates combine', () => {
    const mine = profile(['2026-12-02', 81], ['2026-12-01', 80]);
    const theirs = profile(['2026-12-03', 82], ['2026-12-01', 80]);
    const merged = profile(['2026-12-03', 82], ['2026-12-02', 81], ['2026-12-01', 80]);
    expect(mergeProblem(path, mine, theirs, merged)).toBeNull();
    expect(mergeProblem(path, base, base, base)).toBeNull();
  });

  it.each([
    ['one newline', '# Profile\n\nTrains at home.\n'],
    ['a blank line', '# Profile\n\nTrains at home.\n\n'],
    ['nothing in it', ''],
  ])('asks when a coach-written profile ending in %s would get an app block from each device', (_, coach) => {
    const [mine, theirs] = [81, 82].map(kg =>
      setProfile(coach, { ...EMPTY_PROFILE, weights: [{ date: '2026-12-02', kg }] }),
    );
    const merged = merge3(coach, mine!, theirs!);
    expect(merged).not.toBeNull();
    expect(mergeProblem(path, mine!, theirs!, merged!)).toMatch(/two app blocks/);
  });
});
