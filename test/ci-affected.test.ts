import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  affected,
  FEATURE_DIRS,
  e2eGroups,
  SHELL_FANOUT,
  githubOutputs,
  SILO_FILES,
  SILO_TAGS,
  SMOKE_SPEC,
  summary,
} from '../scripts/ci-affected.ts';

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

  it('change files: lint only, so a docs PR with one runs no e2e', () => {
    expect(affected(['docs/ci.md', 'change/x.json'])).toMatchObject({
      app: false,
      e2e: [],
      visual: false,
      cargo: false,
    });
  });

  it('a change file next to code does not reduce what the code runs', () => {
    expect(affected(['src/features/train/WorkoutContainer.tsx', 'change/x.json'])).toEqual(
      expect.objectContaining({ app: true, e2e: ['@train', '@shell'], visual: true }),
    );
  });

  it('anything else under change/ is not a change file: every e2e job', () => {
    expect(affected(['change/nested/x.json']).e2e).toEqual(ALL);
    expect(affected(['change/x.ts']).e2e).toEqual(ALL);
  });

  it('a silo file: that silo, @shell and visual', () => {
    expect(affected(['e2e/train.spec.ts'])).toMatchObject({
      app: true,
      e2e: ['@train', '@shell'],
      visual: true,
      cargo: false,
    });
    expect(affected(['e2e/results.spec.ts', 'e2e/library.spec.ts']).e2e).toEqual(['@shell', '@library', '@results']);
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

  it('the More screens and the app shell: @shell and visual, not every job (#182)', () => {
    for (const f of ['src/features/more/MoreScreen.tsx', 'src/features/more/routes.tsx', 'src/app/shell/NavBar.tsx']) {
      expect(affected([f]), f).toMatchObject({ app: true, e2e: ['@shell'], visual: true, cargo: false });
    }
    // Shell files that reach into first run, chat or sync run every job: the shell spec does not cover those.
    for (const f of SHELL_FANOUT) expect(affected([f]).e2e, f).toEqual(ALL);
    // The shared app files next to the shell still run everything.
    expect(affected(['src/app/AppProviders.tsx']).e2e).toEqual(ALL);
  });

  it('every mapped path still exists, so a deleted screen cannot linger in the map', () => {
    const stale = [...Object.values(SILO_FILES).flat(), ...Object.keys(FEATURE_DIRS)].filter(path => !existsSync(path));
    expect(stale).toEqual([]);
  });

  it('a test next to the code: typecheck, unit and build only', () => {
    for (const f of ['src/features/first-run/wizard/planEdits.test.ts', 'lib/commands/define.test.ts']) {
      expect(affected([f])).toMatchObject({ app: true, e2e: [], visual: false });
    }
  });

  it('new shared folders run every e2e job', () => {
    for (const f of ['src/ui/Stepper/Stepper.tsx', 'src/shared/strings.ts', 'src/app/Shell.tsx']) {
      expect(affected([f]).e2e).toEqual(ALL);
    }
  });

  it('a shared or unknown file: every e2e job', () => {
    for (const f of [
      'lib/types.ts',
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

  it('release plumbing: typecheck, unit and build only, no e2e or visual', () => {
    for (const f of [
      '.github/workflows/release.yml',
      '.github/workflows/updater-manifest.yml',
      'scripts/find-apk.ts',
      'scripts/apk-signer.ts',
      'scripts/release-version.ts',
      'scripts/updater-manifest.ts',
    ]) {
      expect(affected([f]), f).toMatchObject({ app: true, e2e: [], visual: false, cargo: false });
    }
  });

  it('a docs file under src-tauri/ is lint only, not cargo', () => {
    expect(affected(['src-tauri/README.md'])).toMatchObject({ app: false, e2e: [], visual: false, cargo: false });
  });

  it('native shell: cargo only', () => {
    expect(affected(['src-tauri/src/lib.rs'])).toMatchObject({ app: false, e2e: [], visual: false, cargo: true });
  });

  it('unit tests and visual baselines run only their own job', () => {
    expect(affected(['test/units.test.ts'])).toMatchObject({ app: true, e2e: [], visual: false });
    expect(affected(['e2e/visual/__screenshots__/train-light.png'])).toMatchObject({ e2e: [], visual: true });
    expect(affected(['e2e/a11y/known.ts'])).toMatchObject({ e2e: [], visual: true });
  });

  it('every e2e spec in the repo is mapped to its own silo (the smoke spec has its own job)', () => {
    for (const spec of readdirSync('e2e').filter(f => f.endsWith('.spec.ts') && `e2e/${f}` !== SMOKE_SPEC)) {
      const tag = `@${spec.replace('.spec.ts', '')}`;
      expect(affected([`e2e/${spec}`]).e2e, spec).toContain(tag);
      expect(affected([`e2e/${spec}`]).e2e, spec).not.toContain('untagged');
    }
  });
});

describe('e2eGroups', () => {
  it('puts each tag in its bucket, in bucket order, and drops empty buckets', () => {
    expect(e2eGroups(['@chat', '@train', 'untagged'])).toEqual([
      { name: 'group-1', silos: '@train' },
      { name: 'group-2', silos: '@chat' },
      { name: 'group-3', silos: 'untagged' },
    ]);
    expect(e2eGroups([])).toEqual([]);
  });

  it('runs a tag no bucket lists in group-extra, so it is never skipped', () => {
    expect(e2eGroups(['@train', '@new', '@newer'])).toEqual([
      { name: 'group-1', silos: '@train' },
      { name: 'group-extra', silos: '@new @newer' },
    ]);
  });
});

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
    expect(githubOutputs(a)).toBe(
      'app=true\nvisual=true\ncargo=false\ne2e=[{"name":"group-1","silos":"@train"},{"name":"group-2","silos":"@shell"}]\n',
    );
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
    expect(githubOutputs(a)).toBe(`app=true\nvisual=true\ncargo=true\ne2e=${JSON.stringify(e2eGroups(ALL))}\n`);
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

// The CLI as the workflow will call it (#114): plain `node`, changed files on stdin.
describe('the --github CLI', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  const files = () => {
    const dir = mkdtempSync(join(tmpdir(), 'ci-affected-'));
    dirs.push(dir);
    return { output: join(dir, 'output'), summary: join(dir, 'summary') };
  };
  const run = (env: Record<string, string>, args = ['--github']) => {
    const { GITHUB_OUTPUT: _o, GITHUB_STEP_SUMMARY: _s, ...rest } = process.env;
    return spawnSync(process.execPath, ['scripts/ci-affected.ts', ...args], {
      input: 'src/features/train/x.ts\n',
      encoding: 'utf8',
      env: { ...rest, ...env },
    });
  };
  const a = affected(['src/features/train/x.ts']);

  it('appends the outputs and summary, keeping what the files already hold, and prints pretty JSON', () => {
    const f = files();
    writeFileSync(f.output, 'earlier=1\n');
    writeFileSync(f.summary, '# Earlier step\n');
    const r = run({ GITHUB_OUTPUT: f.output, GITHUB_STEP_SUMMARY: f.summary });
    expect(r.status).toBe(0);
    expect(readFileSync(f.output, 'utf8')).toBe(`earlier=1\n${githubOutputs(a)}`);
    expect(readFileSync(f.summary, 'utf8')).toBe(`# Earlier step\n${summary(a)}`);
    expect(r.stdout).toBe(`${JSON.stringify(a, null, 2)}\n`);
  });

  it.each([
    ['GITHUB_OUTPUT', { GITHUB_STEP_SUMMARY: 'summary' }],
    ['GITHUB_STEP_SUMMARY', { GITHUB_OUTPUT: 'output' }],
  ])('exits 1 without %s and writes nothing', (_missing, which) => {
    const f = files();
    const env = Object.fromEntries(
      Object.entries(which).map(([k, v]) => [k, v === 'output' ? f.output : f.summary]),
    ) as Record<string, string>;
    const r = run(env);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('--github needs GITHUB_OUTPUT and GITHUB_STEP_SUMMARY');
    expect(r.stdout).toBe('');
    expect(readdirSync(dirname(f.output))).toEqual([]);
  });

  it('without --github: one line of JSON and no files touched', () => {
    const f = files();
    const r = run({ GITHUB_OUTPUT: f.output, GITHUB_STEP_SUMMARY: f.summary }, []);
    expect(r.status).toBe(0);
    expect(r.stdout).toBe(`${JSON.stringify(a)}\n`);
    expect(readdirSync(dirname(f.output))).toEqual([]);
  });
});

// A file mapped to one silo must only be imported by that silo's own files: otherwise a change to it can break
// another silo's screens while CI runs only this silo's e2e job. Files imported more widely stay unmapped (run all).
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
  // The router, its per-feature route modules and the entry point import every screen. A screen that crashes on load
  // breaks the whole app, which the @shell job (always run next to a silo's job) catches.
  const ROUTERS = ['src/routes.tsx', 'src/main.tsx'];
  const isRouter = (file: string) => ROUTERS.includes(file) || /^src\/features\/[^/]+\/routes\.tsx$/.test(file);
  // A feature folder is part of its silo (FEATURE_DIRS), so it may still import the silo's legacy files until they move in.
  const inFeature = (file: string, tag: string) =>
    Object.entries(FEATURE_DIRS).some(([dir, t]) => t === tag && file.startsWith(dir));
  for (const [tag, files] of Object.entries(SILO_FILES)) {
    it(tag, () => {
      const leaks = files.flatMap(file =>
        (importers.get(file) ?? [])
          .filter(i => !files.includes(i) && !inFeature(i, tag) && !isRouter(i))
          .map(i => `${file} <- ${i}`),
      );
      expect(leaks).toEqual([]);
    });
  }
});
