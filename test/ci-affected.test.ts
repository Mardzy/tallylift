import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  affected,
  ALSO,
  diskRepo,
  e2eGroups,
  FEATURE_DIRS,
  githubOutputs,
  graph,
  MOUNTS,
  screenshotOutputs,
  SILO_TAGS,
  SMOKE_SPEC,
  summary,
  WRAPPERS,
  type Repo,
} from '../scripts/ci-affected.ts';

const ALL = [...SILO_TAGS, 'untagged'];

// The real tree, read once.
const disk = diskRepo();
const cache = new Map<string, string>();
const repo: Repo = {
  ...disk,
  read: path => {
    if (!cache.has(path)) cache.set(path, disk.read(path));
    return cache.get(path)!;
  },
};

/** A made-up tree: path -> source. */
const tree = (sources: Record<string, string>): Repo => ({
  files: Object.keys(sources),
  exists: path => path in sources,
  read: path => sources[path] ?? '',
});

const APP = {
  'src/main.tsx': "import { Shell } from './app/Shell';\nimport { ROUTES } from './routes';",
  'src/app/Shell.tsx': "import { ChatFrame, CoachButton } from '../features/chat';\nexport const Shell = () => null;",
  'src/routes.tsx': "import { routes as train } from './features/train/routes';\nexport const ROUTES = [train];",
  'src/features/chat/index.ts':
    "export { ChatFrame } from './ChatFrame';\nexport { CoachButton } from './CoachButton';",
  'src/features/chat/ChatFrame.tsx': "import { say } from './say';\nexport const ChatFrame = say;",
  'src/features/chat/CoachButton.tsx': 'export const CoachButton = 1;',
  'src/features/chat/say.ts': 'export const say = 1;',
  'src/features/train/routes.tsx': "import { TrainScreen } from './TrainScreen';\nexport const routes = [TrainScreen];",
  'src/features/train/TrainScreen.tsx':
    "import { sum } from '../../../lib/sum';\nimport type { Kind } from '../../../lib/types';\nexport const TrainScreen = sum;",
  'lib/sum.ts': 'export const sum = 1;',
  'lib/types.ts': 'export type Kind = string;',
  'lib/sum.test.ts': "import { sum } from './sum';",
  'test/docs.test.ts': "import { readFileSync } from 'node:fs';",
};

const run = (files: string[]) => affected(files, repo);
const screens = (files: string[]) => run(files).visual.map(v => v.grep);
const none = { app: false, build: false, smoke: false, e2e: [], visual: [], cargo: false };

describe('following imports', () => {
  const made = tree(APP);

  it("runs the silos that use a file, wherever it lives, and the screens they're on", () => {
    const a = affected(['lib/sum.ts'], made);
    expect(a.e2e).toEqual(['@train', '@shell', '@results', '@chat']);
    expect(a.visual.map(v => v.grep)).toEqual(Array(3).fill('@train|@results|@chat'));
    expect(a.unit).toEqual(['lib/sum.test.ts', 'test/docs.test.ts']);
    expect(a).toMatchObject({ app: true, build: true, smoke: true, cargo: false });
  });

  it('stops at a mounted feature component, but not at what the shell always shows', () => {
    expect(affected(['src/features/chat/say.ts'], made).e2e).toEqual(['@shell', '@chat']);
    expect(affected(['src/features/chat/CoachButton.tsx'], made).e2e).toEqual(ALL);
  });

  it('a barrel stands for all it re-exports', () => {
    expect(affected(['src/features/chat/index.ts'], made).e2e).toEqual(ALL);
  });

  it('a barrel that also re-exports types is still a barrel', () => {
    const made2 = tree({
      ...APP,
      'lib/index.ts': "export * from './sum';\nexport type { Kind } from './types';",
    });
    expect(affected(['lib/index.ts'], made2).e2e).toEqual(['@train', '@shell', '@results', '@chat']);
    // In the real tree too.
    for (const f of ['lib/commands/index.ts', 'lib/releases/index.ts', 'src/shared/dictation/index.ts']) {
      expect(run([f]).build, f).toBe(true);
    }
  });

  it('a type-only import reaches nothing at run time', () => {
    expect(affected(['lib/types.ts'], made)).toMatchObject({ app: true, e2e: [], visual: [], smoke: false });
    expect(graph(made).importers.get('lib/types.ts')).toBeUndefined();
  });

  it('every MOUNTS file and feature folder still exists, so nothing stale is left in the script', () => {
    const stale = [...Object.keys(MOUNTS), ...WRAPPERS, ...Object.keys(FEATURE_DIRS)].filter(path => !existsSync(path));
    expect(stale).toEqual([]);
    const tags = [...Object.values(MOUNTS), ...Object.values(FEATURE_DIRS), ...Object.values(ALSO)].flat();
    expect(tags.filter(t => !SILO_TAGS.includes(t))).toEqual([]);
  });

  it('every folder under src/features/ is a silo', () => {
    const missing = readdirSync('src/features').filter(dir => !FEATURE_DIRS[`src/features/${dir}/`]);
    expect(missing).toEqual([]);
  });
});

describe('which checks a change needs', () => {
  it('docs and change files: no app checks, only the tests that read files', () => {
    for (const f of ['README.md', 'docs/data-format.md', '.claude/settings.json', 'src-tauri/README.md']) {
      const a = run([f, 'change/x.json']);
      expect(a, f).toMatchObject(none);
      expect(a.unit, f).toContain('test/disclaimer-readme.test.ts');
      expect(a.unit, f).not.toContain('test/units.test.ts');
    }
  });

  it('lint config and change files alone: lint only', () => {
    expect(run(['eslint.config.js', 'change/x.json'])).toMatchObject({ ...none, unit: [] });
  });

  it("a feature's screen: its silo, @shell, and its screenshots at every size", () => {
    const a = run(['src/features/profile/SettingsScreen.tsx', 'change/x.json']);
    expect(a).toMatchObject({ app: true, build: true, smoke: true, e2e: ['@shell', '@profile'], cargo: false });
    expect(a.visual).toEqual([
      { name: 'phone', sizes: 'phone', grep: '@profile', a11y: true },
      { name: 'more-1', sizes: 'phone-landscape tablet tablet-landscape', grep: '@profile', a11y: false },
      { name: 'more-2', sizes: 'laptop desktop wide', grep: '@profile', a11y: false },
    ]);
  });

  it('screens that show another silo bring it along', () => {
    expect(screens(['src/features/train/TrainScreen.tsx'])[0]).toBe('@train|@results|@chat');
    expect(screens(['src/features/results/ResultsContainer.tsx'])[0]).toBe('@train|@results');
    expect(run(['src/features/first-run/popular/PopularSplits.tsx']).e2e).toEqual(['@shell', '@splits', '@first-run']);
  });

  it('the app entry, the router and unknown files run everything', () => {
    for (const f of [
      'src/main.tsx',
      'src/routes.tsx',
      'src/theme.ts',
      'sample-data/athletes/sam/log/2026-12-11.md',
      'sample-data/README.md',
      'index.html',
      'public/theme-init.js',
      'vite.config.ts',
      'playwright.config.ts',
      'CHANGELOG.md',
      'brand-new.cfg',
    ]) {
      expect(run([f]), f).toMatchObject({ app: true, unit: 'all', build: true, smoke: true, e2e: ALL, cargo: false });
      expect(screens([f]), f).toEqual(['', '', '']);
    }
  });

  it('what wraps every screen runs everything, though the rest of its feature is mounted', () => {
    for (const f of WRAPPERS) {
      expect(run([f]), f).toMatchObject({ e2e: ALL });
      expect(screens([f]), f).toEqual(['', '', '']);
    }
  });

  it('CI and toolchain files: everything, cargo included', () => {
    for (const f of ['.github/workflows/check.yml', 'package.json', 'pnpm-lock.yaml', 'scripts/ci-affected.ts']) {
      expect(run([f]), f).toMatchObject({ app: true, unit: 'all', e2e: ALL, cargo: true });
    }
  });

  it('other workflows and GitHub settings: only the tests that read files', () => {
    for (const f of ['.github/workflows/release.yml', '.github/CODEOWNERS', 'scripts/adopt-baselines.sh']) {
      expect(run([f]), f).toMatchObject(none);
      expect(run([f]).unit, f).toContain('test/changes.test.ts');
    }
  });

  it('a script: typecheck and its tests', () => {
    const a = run(['scripts/agent-guard.ts']);
    expect(a).toMatchObject({ ...none, app: true });
    expect(a.unit).toContain('test/factory-rails.test.ts');
  });

  it('native shell: cargo, no web build', () => {
    expect(run(['src-tauri/src/lib.rs'])).toMatchObject({ ...none, cargo: true });
  });

  it('a unit test: typecheck and that test', () => {
    const a = run(['test/units.test.ts']);
    expect(a).toMatchObject({ ...none, app: true });
    expect(a.unit).toContain('test/units.test.ts');
    expect(a.unit).not.toContain('test/cardio.test.ts');
  });

  it('a silo spec runs that silo; the smoke spec, smoke only', () => {
    expect(run(['e2e/library.spec.ts'])).toMatchObject({ e2e: ['@shell', '@library'], visual: [], build: false });
    expect(run([SMOKE_SPEC])).toMatchObject({ ...none, app: true, smoke: true });
  });

  it('a file under e2e/ runs the unit tests that import it', () => {
    expect(run(['e2e/visual/sizes.ts']).unit).toEqual(
      expect.arrayContaining(['test/visual-sizes.test.ts', 'test/screenshot-sizes.test.ts']),
    );
  });

  it('end-to-end helpers run what imports them', () => {
    expect(run(['e2e/helpers.ts'])).toMatchObject({ e2e: SILO_TAGS, smoke: true });
    expect(screens(['e2e/helpers.ts'])).toEqual(['', '', '']);
    expect(screens(['e2e/visual/screens.ts'])).toEqual(['', '', '']);
    expect(run(['e2e/a11y/known.ts'])).toMatchObject({ e2e: [], smoke: false });
  });

  it('every e2e spec is run by a change to it (the smoke spec has its own step)', () => {
    for (const spec of readdirSync('e2e').filter(f => f.endsWith('.spec.ts') && `e2e/${f}` !== SMOKE_SPEC)) {
      expect(run([`e2e/${spec}`]).e2e, spec).toContain(`@${spec.replace('.spec.ts', '')}`);
    }
  });

  it('baselines alone: those screens at those sizes, and no scan', () => {
    const shots = 'e2e/visual/__screenshots__';
    const a = run([`${shots}/tablet/bar-dark-left.png`, `${shots}/wide/about-light.png`]);
    expect(a).toMatchObject({ app: false, build: false, e2e: [] });
    expect(a.visual).toEqual([
      { name: 'more-1', sizes: 'tablet', grep: ' (bar dark-left)( @|$)', a11y: false },
      { name: 'more-2', sizes: 'wide', grep: ' (about light)( @|$)', a11y: false },
    ]);
    const grep = new RegExp(a.visual[0]!.grep);
    expect(grep.test('visual-tablet screens.visual.ts dark-left bar dark-left @shell')).toBe(true);
    expect(grep.test('visual-tablet screens.visual.ts dark-left sidebar dark-left @shell')).toBe(false);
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
  it('a change that needs no app checks', () => {
    const a = run(['eslint.config.js']);
    expect(githubOutputs(a)).toBe('app=false\nunit=\nbuild=false\nsmoke=false\nvisual=[]\ncargo=false\ne2e=[]\n');
    expect(screenshotOutputs(a)).toBe('wanted=all\nscreens=\n');
    expect(summary(a)).toContain('- e2e: none\n- visual: none\n');
    expect(summary(a)).toContain('- eslint.config.js: lint only');
  });

  it("one silo's change", () => {
    const a = run(['src/features/profile/SettingsScreen.tsx']);
    expect(githubOutputs(a)).toContain('build=true\nsmoke=true\nvisual=[{"name":"phone"');
    expect(githubOutputs(a)).toContain('e2e=[{"name":"group-2","silos":"@shell @profile"}]\n');
    expect(screenshotOutputs(a)).toBe(
      'wanted=phone phone-landscape tablet tablet-landscape laptop desktop wide\nscreens=@profile\n',
    );
    expect(summary(a)).toContain('- e2e: @shell, @profile\n');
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
  const cli = (env: Record<string, string>, args = ['--github']) => {
    const { GITHUB_OUTPUT: _o, GITHUB_STEP_SUMMARY: _s, ...rest } = process.env;
    return spawnSync(process.execPath, ['scripts/ci-affected.ts', ...args], {
      input: 'src/features/train/TrainScreen.tsx\n',
      encoding: 'utf8',
      env: { ...rest, ...env },
    });
  };
  const a = affected(['src/features/train/TrainScreen.tsx'], repo);

  it('appends the outputs and summary, keeping what the files already hold, and prints pretty JSON', () => {
    const f = files();
    writeFileSync(f.output, 'earlier=1\n');
    writeFileSync(f.summary, '# Earlier step\n');
    const r = cli({ GITHUB_OUTPUT: f.output, GITHUB_STEP_SUMMARY: f.summary });
    expect(r.status).toBe(0);
    expect(readFileSync(f.output, 'utf8')).toBe(`earlier=1\n${githubOutputs(a)}`);
    expect(readFileSync(f.summary, 'utf8')).toBe(`# Earlier step\n${summary(a)}`);
    expect(r.stdout).toBe(`${JSON.stringify(a, null, 2)}\n`);
  });

  it('--screenshots: the sizes and screens the label remakes', () => {
    const f = files();
    const r = cli({ GITHUB_OUTPUT: f.output, GITHUB_STEP_SUMMARY: f.summary }, ['--screenshots']);
    expect(r.status).toBe(0);
    expect(readFileSync(f.output, 'utf8')).toBe(screenshotOutputs(a));
  });

  it.each([
    ['GITHUB_OUTPUT', { GITHUB_STEP_SUMMARY: 'summary' }],
    ['GITHUB_STEP_SUMMARY', { GITHUB_OUTPUT: 'output' }],
  ])('exits 1 without %s and writes nothing', (_missing, which) => {
    const f = files();
    const env = Object.fromEntries(
      Object.entries(which).map(([k, v]) => [k, v === 'output' ? f.output : f.summary]),
    ) as Record<string, string>;
    const r = cli(env);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('--github needs GITHUB_OUTPUT and GITHUB_STEP_SUMMARY');
    expect(r.stdout).toBe('');
    expect(readdirSync(dirname(f.output))).toEqual([]);
  });

  it('without --github: one line of JSON and no files touched', () => {
    const f = files();
    const r = cli({ GITHUB_OUTPUT: f.output, GITHUB_STEP_SUMMARY: f.summary }, []);
    expect(r.status).toBe(0);
    expect(r.stdout).toBe(`${JSON.stringify(a)}\n`);
    expect(readdirSync(dirname(f.output))).toEqual([]);
  });
});
