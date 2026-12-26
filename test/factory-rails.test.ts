import { describe, expect, it } from 'vitest';
import { blockedFiles, report as guardReport } from '../scripts/agent-guard.ts';
import {
  changesReviews,
  median,
  parseDays,
  report,
  revertedNumbers,
  summarize,
  type AgentPr,
} from '../scripts/factory-metrics.ts';

describe('protected files', () => {
  it('blocks workflows, CI setup, the guard itself, signing config, keys and the loop rules', () => {
    const blocked = [
      '.github/workflows/check.yml',
      '.github/workflows/new-release.yml',
      '.github/actions/setup/action.yml',
      '.github/CODEOWNERS',
      'scripts/agent-guard.ts',
      'scripts/ci-affected.ts',
      'scripts/scope-check.ts',
      'scripts/pr-files.ts',
      'scripts/auto-revert.ts',
      'scripts/screenshot-sizes.ts',
      'scripts/adopt-baselines.sh',
      'src-tauri/tauri.conf.json',
      'src-tauri/tauri.android.conf.json',
      'src-tauri/capabilities/default.json',
      'src-tauri/gen/android/app/build.gradle.kts',
      'src-tauri/gen/android/keystore.properties',
      'release/upload.jks',
      '.claude/settings.json',
      '.claude/loop/author.md',
      '.claude/skills/new-component/SKILL.md',
      'src-tauri/gen/android/app/src/main/AndroidManifest.xml',
      'eslint.config.js',
      'eslint-rules/fluentui.js',
      '.pnpmfile.cjs',
      'tsconfig.json',
      'vite.config.ts',
      'playwright.config.ts',
      'AGENTS.md',
      'CONTRIBUTING.md',
      'docs/conventions.md',
      'package.json',
      '.nvmrc',
      'prettier.config.js',
      '.mcp.json',
      '.claude/agents/reviewer.md',
      '.claude/commands/start.md',
    ];
    expect(blockedFiles(blocked).map(b => b.file)).toEqual(blocked);
  });

  it('lets ordinary app, test, docs and template changes through', () => {
    const allowed = [
      'src/features/train/TrainScreen.tsx',
      'src-tauri/src/lib.rs',
      'lib/store/index.ts',
      'test/session.test.ts',
      'docs/ci.md',
      '.github/pull_request_template.md',
      'docs/data-format.md',
      'src/features/train/README.md',
      'scripts/flags.ts',
      'pnpm-lock.yaml',
      'e2e/visual/__screenshots__/phone/train.png',
    ];
    expect(blockedFiles(allowed)).toEqual([]);
  });

  it('names each blocked file and why', () => {
    expect(guardReport(blockedFiles(['.github/workflows/check.yml']))).toContain(
      '- .github/workflows/check.yml: CI and release workflows',
    );
    expect(guardReport([])).toBe('agent-guard: no protected files changed.');
    expect(guardReport(blockedFiles(['AGENTS.md']), true)).toContain('not an `agent` PR, so this passes');
  });
});

describe('agent metrics', () => {
  const since = new Date('2026-12-07T00:00:00Z');
  const until = new Date('2026-12-14T00:00:00Z');
  const pr = (over: Partial<AgentPr>): AgentPr => ({
    number: 1,
    createdAt: '2026-12-08T10:00:00Z',
    mergedAt: null,
    closedAt: null,
    ciFailures: 0,
    reworkRounds: 0,
    ...over,
  });

  it('finds the PRs a revert names', () => {
    expect(revertedNumbers('Reverts Mardzy/tallylift#12')).toEqual([12]);
    expect(revertedNumbers('Reverts #7 (Add flags) because `check` failed')).toEqual([7]);
    expect(revertedNumbers('Fixes #3')).toEqual([]);
  });

  it('counts published changes reviews as rework rounds', () => {
    expect(
      changesReviews([
        '<!-- agent-review ccf44fa945a1af095f58ff6454845d53704df660 changes -->\n**Review**',
        '<!-- agent-review 1234567 pass -->',
        'Looks good, but changes needed',
      ]),
    ).toBe(1);
  });

  it('accepts only whole days from 1 to 366', () => {
    expect(parseDays(undefined)).toBe(7);
    expect(parseDays('14')).toBe(14);
    expect(parseDays('abc')).toBeUndefined();
    expect(parseDays('0')).toBeUndefined();
    expect(parseDays('1.5')).toBeUndefined();
  });

  it('takes the median of odd and even lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('counts the week and averages over PRs that finished in it', () => {
    const prs = [
      pr({
        number: 1,
        mergedAt: '2026-12-08T14:00:00Z',
        closedAt: '2026-12-08T14:00:00Z',
        ciFailures: 2,
        reworkRounds: 1,
      }),
      pr({ number: 2, mergedAt: '2026-12-09T20:00:00Z', closedAt: '2026-12-09T20:00:00Z' }),
      pr({ number: 3, closedAt: '2026-12-10T00:00:00Z', ciFailures: 1, reworkRounds: 2 }),
      pr({ number: 4 }), // still open
      pr({ number: 5, createdAt: '2026-12-01T00:00:00Z', mergedAt: '2026-12-02T00:00:00Z' }), // last week
    ];
    expect(summarize(prs, [1, 1], since, until)).toEqual({
      since: '2026-12-07',
      until: '2026-12-14',
      opened: 4,
      merged: 2,
      closedUnmerged: 1,
      reverted: 1,
      ciFailuresPerPr: 1,
      reworkRoundsPerPr: 1,
      medianHoursToMerge: 19,
    });
  });

  it('prints n/a when nothing finished', () => {
    expect(report(summarize([], [], since, until))).toContain('| 0 | 0 | 0 | 0 | n/a | n/a | n/a |');
  });
});
