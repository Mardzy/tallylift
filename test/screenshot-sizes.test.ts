import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SIZES } from '../e2e/visual/sizes.ts';
import { errorMessage, pickSizes, readSizes, run, summaryTable } from '../scripts/screenshot-sizes.ts';

const ALL = ['phone', 'tablet', 'laptop'];

describe('pickSizes', () => {
  it('all returns every size, rest every size but phone', () => {
    expect(pickSizes('all', ALL)).toEqual({ ok: true, sizes: ALL });
    expect(pickSizes('rest', ALL)).toEqual({ ok: true, sizes: ['tablet', 'laptop'] });
  });

  it('keeps a subset in the order given', () => {
    expect(pickSizes('laptop  phone', ALL)).toEqual({ ok: true, sizes: ['laptop', 'phone'] });
  });

  it('names the first unknown size', () => {
    expect(pickSizes('phone watch fridge', ALL)).toEqual({ ok: false, code: 'unknown-size', size: 'watch' });
  });

  it('refuses fresh with screens, before looking at the sizes', () => {
    expect(pickSizes('watch', ALL, { fresh: true, screens: '@train' })).toEqual({
      ok: false,
      code: 'fresh-with-screens',
    });
  });

  it('allows fresh alone and screens alone', () => {
    expect(pickSizes('phone', ALL, { fresh: true, screens: '' }).ok).toBe(true);
    expect(pickSizes('phone', ALL, { fresh: false, screens: '@train' }).ok).toBe(true);
  });

  it('drops a size named twice, keeping the first place', () => {
    expect(pickSizes('phone laptop phone', ALL)).toEqual({ ok: true, sizes: ['phone', 'laptop'] });
  });

  it('refuses an empty pick', () => {
    expect(pickSizes('  ', ALL)).toEqual({ ok: false, code: 'no-sizes' });
  });
});

describe('errorMessage', () => {
  it('keeps the wording the workflow had', () => {
    expect(errorMessage({ code: 'unknown-size', size: 'watch' }, ALL)).toBe(
      '::error::Unknown size "watch". Sizes: phone tablet laptop',
    );
    expect(errorMessage({ code: 'fresh-with-screens' }, ALL)).toBe(
      '::error::"fresh" remakes every screen of a size: leave "screens" empty, or untick "fresh".',
    );
  });
});

describe('summaryTable', () => {
  const dir = (s: string) => `e2e/visual/__screenshots__/${s}`;
  const status = [
    `A\t${dir('phone')}/a.png`,
    `A\t${dir('phone')}/b.png`,
    `M\t${dir('phone')}/c.png`,
    `D\t${dir('tablet')}/d.png`,
    `M\t${dir('phone-landscape')}/e.png`,
    `R100\t${dir('tablet')}/f.png\t${dir('tablet')}/g.png`,
    '',
  ].join('\n');

  it('counts adds, changes and removals per size, and does not mix phone with phone-landscape', () => {
    expect(summaryTable(['phone', 'tablet', 'laptop'], status)).toBe(
      [
        '| Size | Added | Changed | Removed |',
        '|---|---|---|---|',
        '| phone | 2 | 1 | 0 |',
        '| tablet | 0 | 0 | 1 |',
        '| laptop | 0 | 0 | 0 |',
      ].join('\n'),
    );
  });

  it('counts a path git quoted (non-ASCII) and one with plain non-ASCII characters', () => {
    const quoted = `A\t"${dir('phone')}/caf\\303\\251.png"\nA\t${dir('phone')}/café.png\n`;
    expect(summaryTable(['phone'], quoted)).toContain('| phone | 2 | 0 | 0 |');
  });

  it('handles empty git output', () => {
    expect(summaryTable(['phone'], '')).toContain('| phone | 0 | 0 | 0 |');
  });
});

describe('run', () => {
  const noGit = () => '';

  it('pick returns sizes=<json> from the real SIZES', async () => {
    const result = await run('pick', { WANTED: 'phone laptop' }, noGit);
    expect(result).toEqual({ out: 'sizes=["phone","laptop"]', print: [], code: 0 });
  });

  it('pick defaults to phone, and all matches SIZES', async () => {
    expect((await run('pick', {}, noGit)).out).toBe('sizes=["phone"]');
    expect((await run('pick', { WANTED: 'all' }, noGit)).out).toBe(`sizes=${JSON.stringify(Object.keys(SIZES))}`);
    expect(await readSizes()).toEqual(Object.keys(SIZES));
  });

  it('pick reports a bad input as an error line and exit code 1', async () => {
    const result = await run('pick', { WANTED: 'watch' }, noGit);
    expect(result.code).toBe(1);
    expect(result.print[0]).toMatch(/^::error::Unknown size "watch"\. Sizes: phone /);
    expect((await run('pick', { FRESH: 'true', SCREENS: '@train' }, noGit)).code).toBe(1);
  });

  it('summary prints the table from git', async () => {
    const git = (args: string[]) =>
      args.includes('--name-status') ? `A\te2e/visual/__screenshots__/phone/a.png\n` : '';
    expect((await run('summary', { SIZES: 'phone laptop' }, git)).print[0]).toContain('| phone | 1 | 0 | 0 |');
  });

  it('an unknown command exits 2', async () => {
    expect((await run('nope', {}, noGit)).code).toBe(2);
  });
});

describe('CLI', () => {
  it('writes sizes=<json> to $GITHUB_OUTPUT, as the workflow reads it', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'sizes-')), 'out');
    writeFileSync(file, '');
    execFileSync('node', ['scripts/screenshot-sizes.ts', 'pick'], {
      env: { ...process.env, WANTED: 'rest', GITHUB_OUTPUT: file },
    });
    expect(readFileSync(file, 'utf8')).toBe(`sizes=${JSON.stringify(Object.keys(SIZES).filter(s => s !== 'phone'))}\n`);
  });
});
