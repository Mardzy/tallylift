import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { affected, githubOutputs, SILO_FILES, SILO_TAGS, SMOKE_SPEC, summary } from '../scripts/ci-affected.ts';

const ALL = [...SILO_TAGS, 'untagged'];

describe('which CI jobs a PR needs', () => {
  it('docs and editor config: lint only', () => {
    expect(
      affected([
        '.claude/settings.json',
        'README.md',
        'AGENTS.md',
        'CLAUDE.md',
        'docs/data-format.md',
        'eslint.config.js',
        'eslint-rules/fluentui.js',
        'prettier.config.js',
        '.prettierignore',
      ]),
    ).toMatchObject({
      app: false,
      e2e: [],
      visual: false,
      cargo: false,
    });
  });

  it('a silo file: that silo, @shell and visual', () => {
    expect(affected(['src/Workout.tsx'])).toMatchObject({
      app: true,
      e2e: ['@train', '@shell'],
      visual: true,
      cargo: false,
    });
    expect(affected(['src/HistoryScreen.tsx', 'e2e/library.spec.ts']).e2e).toEqual(['@shell', '@library', '@results']);
  });

  it('the smoke spec: typecheck, no silo e2e (the smoke job runs it on every PR)', () => {
    expect(affected(['e2e/smoke.spec.ts'])).toMatchObject({ app: true, e2e: [], visual: false, cargo: false });
  });

  it('a feature folder: that feature, @shell and visual, with no list to update', () => {
    expect(affected(['src/features/train/WorkoutContainer.tsx'])).toMatchObject({
      app: true,
      e2e: ['@train', '@shell'],
      visual: true,
    });
    expect(affected(['src/features/first-run/wizard/steps/EditStep.tsx']).e2e).toEqual(['@shell', '@first-run']);
    expect(affected(['src/features/about/AboutScreen.tsx']).e2e).toEqual(['@shell']);
  });

  it('a test next to the code: typecheck, unit and build only', () => {
    expect(affected(['src/features/first-run/wizard/planEdits.test.ts'])).toMatchObject({
      app: true,
      e2e: [],
      visual: false,
    });
  });

  it('new shared folders run every e2e job', () => {
    for (const f of ['src/ui/Stepper/Stepper.tsx', 'src/shared/strings.ts', 'src/app/Shell.tsx']) {
      expect(affected([f]).e2e).toEqual(ALL);
    }
  });

  it('a shared or unknown file: every e2e job', () => {
    for (const f of [
      'lib/types.ts',
      'src/Loaded.tsx',
      'src/Page.tsx',
      'src/settings.ts',
      'src/Shell.tsx',
      'src/routes.tsx',
      'src/data/tauri-fs.ts',
      'sample-data/athletes/sam/log/2026-12-11.md',
      'sample-data/README.md',
      'sample-data/athletes/sam/README.md',
      'src/NOTREADME.md',
      'e2e/helpers.ts',
      'playwright.config.ts',
      'src/brand-new.tsx',
      'e2e/new.spec.ts',
    ]) {
      expect(affected([f]).e2e, f).toEqual(ALL);
    }
  });

  it('CI and toolchain files: everything, cargo included', () => {
    for (const f of ['.github/workflows/check.yml', 'package.json', 'pnpm-lock.yaml', 'scripts/ci-affected.ts']) {
      expect(affected([f]), f).toMatchObject({ app: true, e2e: ALL, visual: true, cargo: true });
    }
  });

  it('native shell: cargo only', () => {
    expect(affected(['src-tauri/src/lib.rs'])).toMatchObject({ app: false, e2e: [], visual: false, cargo: true });
  });

  it('unit tests and visual baselines run only their own job', () => {
    expect(affected(['test/units.test.ts'])).toMatchObject({ app: true, e2e: [], visual: false });
    expect(affected(['e2e/visual/__screenshots__/train-light.png'])).toMatchObject({ e2e: [], visual: true });
  });

  it('every e2e spec in the repo is mapped to its own silo (the smoke spec has its own job)', () => {
    for (const spec of readdirSync('e2e').filter(f => f.endsWith('.spec.ts') && `e2e/${f}` !== SMOKE_SPEC)) {
      const tag = `@${spec.replace('.spec.ts', '')}`;
      expect(affected([`e2e/${spec}`]).e2e, spec).toContain(tag);
      expect(affected([`e2e/${spec}`]).e2e, spec).not.toContain('untagged');
    }
  });
});

// A file mapped to one silo must only be imported by that silo's own files: otherwise a change to it can break
// another silo's screens while CI runs only this silo's e2e job. Files imported more widely stay unmapped (run all).
// What the `changes` job writes with --github: its outputs and the run's summary page.
describe('GitHub outputs and summary', () => {
  const why = (...reasons: string[]) => ['', '<details><summary>Why</summary>', '', ...reasons, '', '</details>', ''];

  it('a docs-only change', () => {
    const a = affected(['docs/data-format.md']);
    expect(githubOutputs(a)).toBe('app=false\nvisual=false\ncargo=false\ne2e=[]\n');
    expect(summary(a)).toBe(
      [
        '### Jobs this PR runs',
        '',
        '- typecheck, unit, build: false',
        '- e2e: none',
        '- visual: false',
        '- cargo check: false',
        ...why('- docs/data-format.md: docs or editor config, lint only'),
      ].join('\n'),
    );
  });

  it("one silo's change", () => {
    const a = affected(['src/features/train/x.ts']);
    expect(githubOutputs(a)).toBe('app=true\nvisual=true\ncargo=false\ne2e=["@train","@shell"]\n');
    expect(summary(a)).toBe(
      [
        '### Jobs this PR runs',
        '',
        '- typecheck, unit, build: true',
        '- e2e: @train, @shell',
        '- visual: true',
        '- cargo check: false',
        ...why('- src/features/train/x.ts: feature folder, e2e @train'),
      ].join('\n'),
    );
  });

  it('package.json: everything', () => {
    const a = affected(['package.json']);
    expect(githubOutputs(a)).toBe(`app=true\nvisual=true\ncargo=true\ne2e=${JSON.stringify(ALL)}\n`);
    expect(summary(a)).toBe(
      [
        '### Jobs this PR runs',
        '',
        '- typecheck, unit, build: true',
        `- e2e: ${ALL.join(', ')}`,
        '- visual: true',
        '- cargo check: true',
        ...why('- package.json: CI or toolchain, everything'),
      ].join('\n'),
    );
  });

  it('no e2e: unit tests only', () => {
    const a = affected(['test/plan.test.ts', 'README.md']);
    expect(githubOutputs(a)).toBe('app=true\nvisual=false\ncargo=false\ne2e=[]\n');
    expect(summary(a)).toBe(
      [
        '### Jobs this PR runs',
        '',
        '- typecheck, unit, build: true',
        '- e2e: none',
        '- visual: false',
        '- cargo check: false',
        ...why(
          '- test/plan.test.ts: unit tests, typecheck/unit/build',
          '- README.md: docs or editor config, lint only',
        ),
      ].join('\n'),
    );
  });
});

describe('silo files are only used inside their silo', () => {
  const sources: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name)) sources.push(path);
    }
  };
  for (const dir of ['src', 'lib', 'e2e', 'scripts']) walk(dir);
  const importers = new Map<string, string[]>();
  for (const file of sources) {
    for (const m of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      const base = join(dirname(file), m[1] as string);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(c => sources.includes(c));
      if (target) importers.set(target, [...(importers.get(target) ?? []), file]);
    }
  }
  // The router and entry point import every screen. A screen that crashes on load breaks the whole app, which the
  // @shell job (always run next to a silo's job) catches.
  const ROUTERS = ['src/routes.tsx', 'src/main.tsx'];
  for (const [tag, files] of Object.entries(SILO_FILES)) {
    it(tag, () => {
      const leaks = files.flatMap(file =>
        (importers.get(file) ?? []).filter(i => !files.includes(i) && !ROUTERS.includes(i)).map(i => `${file} <- ${i}`),
      );
      expect(leaks).toEqual([]);
    });
  }
});
