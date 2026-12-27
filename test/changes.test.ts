import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addSection,
  filesWithoutChangeFile,
  highestBump,
  NothingToRelease,
  nextVersion,
  notesFor,
  parseChange,
  planRelease,
  readChanges,
  sections,
  type Change,
} from '../scripts/changes.ts';

const change = (type: Change['type'], comment: string, file = `change/${comment.slice(0, 6)}.json`): Change => ({
  file,
  type,
  comment,
});
const json = (type: string, comment: string) => JSON.stringify({ type, comment });

describe('parseChange', () => {
  it("reads type and comment, and allows beachball's packageName", () => {
    expect(
      parseChange(
        'change/a.json',
        JSON.stringify({ type: 'minor', comment: 'feat: Swipe a set to delete it.', packageName: 'tallylift' }),
      ),
    ).toEqual({ file: 'change/a.json', type: 'minor', comment: 'feat: Swipe a set to delete it.' });
  });

  it.each([
    ['not json', 'nope'],
    ['bad type', json('huge', 'fix: Text')],
    ['no prefix', json('patch', 'Fixed a thing')],
    ['unknown prefix', json('patch', 'wip: Fixed a thing')],
    ['a scope', json('patch', 'fix(train): Timer fixed.')],
    ['no space after colon', json('patch', 'fix:Text')],
    ['too long', json('patch', `fix: ${'x'.repeat(201)}`)],
    ['extra key', JSON.stringify({ type: 'patch', comment: 'fix: Text', email: 'a@b.c' })],
    ['array', '[]'],
  ])('rejects %s and names the file', (_name, content) => {
    expect(() => parseChange('change/x.json', content)).toThrow(/^change\/x\.json:/);
  });
});

describe('versions', () => {
  it('picks the highest bump', () => {
    expect(highestBump([])).toBeUndefined();
    expect(highestBump([change('patch', 'fix: a'), change('major', 'feat: b'), change('minor', 'feat: c')])).toBe(
      'major',
    );
    expect(highestBump([change('none', 'chore: tests')])).toBeUndefined();
  });

  it('bumps a stable version into either channel', () => {
    expect(nextVersion('0.4.0', 'patch', 'stable')).toBe('0.4.1');
    expect(nextVersion('0.4.1', 'minor', 'stable')).toBe('0.5.0');
    expect(nextVersion('0.4.1', 'major', 'stable')).toBe('1.0.0');
    expect(nextVersion('0.4.0', 'minor', 'beta')).toBe('0.5.0-beta.1');
  });

  it('keeps the chosen x.y.z through the betas and drops the suffix for stable', () => {
    expect(nextVersion('0.5.0-beta.1', 'patch', 'beta')).toBe('0.5.0-beta.2');
    expect(nextVersion('0.5.0-beta.2', 'major', 'stable')).toBe('0.5.0');
  });

  it('never gives a version Android cannot order', () => {
    expect(() => nextVersion('0.4.0-beta.98', 'patch', 'beta')).toThrow(/beta\.98/);
    expect(nextVersion('0.4.0-beta.98', 'patch', 'stable')).toBe('0.4.0');
  });

  it('refuses a forced version that does not rise, except for the first release', () => {
    const files = [change('patch', 'fix: a')];
    expect(() => planRelease('0.2.0', files, '', 'beta', '2026-01-01', '0.0.5-beta.1')).toThrow(/not higher/);
    expect(() => planRelease('0.2.0', files, '', 'beta', '2026-01-01', '0.2.0')).toThrow(/not higher/);
    expect(planRelease('0.2.0', files, '', 'beta', '2026-01-01', '0.3.0').version).toBe('0.3.0');
    expect(planRelease('0.1.0', files, '', 'beta', '2026-01-01', '0.1.0-beta.1', true).version).toBe('0.1.0-beta.1');
  });

  it('says nothing to release with its own error, also for none-only changes', () => {
    expect(() => planRelease('0.2.0', [change('none', 'chore: tests')], '', 'stable', '2026-01-01')).toThrow(
      NothingToRelease,
    );
  });
});

describe('changelog', () => {
  const date = '2026-12-26';
  const changes = [
    change('minor', 'feat: Swipe to delete.'),
    change('patch', 'fix: Fixed the timer.'),
    change('minor', 'feat: Dark mode.'),
    change('none', 'chore: Tests only.'),
  ];

  it('groups the entries under New and Fixes', () => {
    const log = addSection('', '0.5.0', date, changes);
    expect(notesFor(log, '0.5.0')).toBe(
      '### New\n\n- Swipe to delete.\n- Dark mode.\n\n### Fixes\n\n- Fixed the timer.',
    );
  });

  it('puts the newest release first and keeps older ones', () => {
    const log = addSection(
      addSection('', '0.5.0', '2026-12-01', [change('minor', 'feat: Older.')]),
      '0.6.0',
      date,
      changes,
    );
    expect(sections(log).map(s => s.version)).toEqual(['0.6.0', '0.5.0']);
    expect(notesFor(log, '0.5.0')).toContain('Older.');
  });

  it('replaces earlier betas of the same release, so the stable notes hold every change', () => {
    let log = addSection('', '0.5.0-beta.1', '2026-12-01', [change('minor', 'feat: One.')]);
    log = addSection(log, '0.5.0-beta.2', '2026-12-02', [change('minor', 'feat: One.'), change('minor', 'feat: Two.')]);
    expect(sections(log).map(s => s.version)).toEqual(['0.5.0-beta.2']);
    log = addSection(log, '0.5.0', '2026-12-03', [change('minor', 'feat: One.'), change('minor', 'feat: Two.')]);
    expect(sections(log).map(s => s.version)).toEqual(['0.5.0']);
    expect(notesFor(log, '0.5.0-beta.2')).toBeUndefined();
  });

  it('after betas that kept the files, the stable release holds every change and uses them up', () => {
    const files = [change('minor', 'feat: One.'), change('patch', 'fix: Two.')];
    const beta = planRelease('0.4.0', files, '', 'beta', '2026-01-01');
    const stable = planRelease(beta.version, files, beta.changelog, 'stable', '2026-01-02');
    expect(stable).toMatchObject({ version: '0.5.0', consume: true });
    expect(sections(stable.changelog).map(x => x.version)).toEqual(['0.5.0']);
    expect(notesFor(stable.changelog, '0.5.0')).toContain('One.');
  });

  it('keeps the change files for a testing build and uses them up for a stable release', () => {
    expect(planRelease('0.4.0', changes, '', 'beta', date).consume).toBe(false);
    expect(planRelease('0.4.0', changes, '', 'stable', date)).toMatchObject({ version: '0.5.0', consume: true });
    expect(() => planRelease('0.4.0', [], '', 'stable', date)).toThrow(NothingToRelease);
  });
});

describe('a beta with only none changes since the last one', () => {
  const files = [change('minor', 'feat: One.')];
  const first = planRelease('0.4.0', files, '', 'beta', '2026-01-01');
  const later = [...files, change('none', 'ci: Two.')];

  it('is not released, but the stable release still is', () => {
    expect(() => planRelease(first.version, later, first.changelog, 'beta', '2026-01-02')).toThrow(NothingToRelease);
    expect(planRelease(first.version, later, first.changelog, 'stable', '2026-01-02').version).toBe('0.5.0');
  });

  it('is released when something users see was added', () => {
    const more = [...later, change('patch', 'fix: Three.')];
    expect(planRelease(first.version, more, first.changelog, 'beta', '2026-01-02').version).toBe('0.5.0-beta.2');
  });
});

describe('filesWithoutChangeFile', () => {
  const diff = (...lines: string[]) => lines.map(l => l.replace(' ', '\t')).join('\n');

  it.each([
    'src/app/App.tsx',
    '.github/workflows/check.yml',
    'docs/ci.md',
    'e2e/README.md',
    'test/README.md',
    '.changeset/a.md',
  ])('asks for one when %s changes', file => expect(filesWithoutChangeFile(diff(`M ${file}`))).toEqual([file]));

  it('lets a revert through, which deletes the change file it undoes', () => {
    expect(filesWithoutChangeFile(diff('M lib/store.ts', 'D change/a.json'))).toEqual([]);
  });

  it('is satisfied by an added change file, not by an edited one', () => {
    expect(filesWithoutChangeFile(diff('M lib/store.ts', 'A change/a.json'))).toEqual([]);
    expect(filesWithoutChangeFile(diff('M lib/store.ts', 'M change/a.json'))).toEqual(['lib/store.ts']);
  });

  it('needs none for tests, screenshots or change files alone', () => {
    const lines = diff(
      'M test/changes.test.ts',
      'M test/fixtures/log/2026-12-08.md',
      'A src/app/App.test.tsx',
      'M e2e/train.spec.ts',
      'M e2e/visual/shots.spec.ts-snapshots/train.png',
      'A docs/screenshots/x/after.png',
      'M change/a.json',
      'D change/b.json',
    );
    expect(filesWithoutChangeFile(lines)).toEqual([]);
  });
});

describe('the files in change/', () => {
  it('are all valid', () => {
    expect(() => readChanges()).not.toThrow();
  });
});

describe('the require command', () => {
  // ci-affected.ts runs no unit tests for a change-file-only diff, so CI's `change file` step must reject a bad one.
  it('fails on an invalid change file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'changes-'));
    try {
      cpSync('scripts', join(dir, 'scripts'), { recursive: true });
      mkdirSync(join(dir, 'change'));
      writeFileSync(join(dir, 'package.json'), '{ "type": "module", "version": "1.0.0" }');
      writeFileSync(join(dir, 'change/bad.json'), '{ "type": "none", "comment": "no prefix" }');
      const run = spawnSync(process.execPath, ['scripts/changes.ts', 'require'], { cwd: dir, input: '' });
      expect(run.status).not.toBe(0);
      expect(String(run.stderr)).toContain('change/bad.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
