// Which CI jobs a PR needs, from the files it changes. Used by the `changes` job in .github/workflows/check.yml.
//
//   git diff --name-only <base> HEAD | node scripts/ci-affected.ts [--github]
//
// Prints JSON: { app, e2e, visual, cargo, reasons }. With --github it also appends the job outputs (githubOutputs) to
// $GITHUB_OUTPUT and the "Jobs this PR runs" summary (summary) to $GITHUB_STEP_SUMMARY. Without it nothing else
// changes: the workflow runs the base branch's copy, so open PRs keep calling it the old way until #114.
// - Docs and editor config (markdown, docs/, .claude/) need nothing beyond lint.
// - Change files (change/*.json) too: every PR adds one, and the lint job's `change file` step validates them.
// - Release plumbing (release.yml, updater-manifest.yml and their scripts) runs typecheck, unit and build, no e2e.
// - A file owned by one silo runs that silo's e2e job, plus @shell (navigation crosses every screen) and visual.
//   Only files used inside their own silo are listed (test/ci-affected.test.ts checks the imports); a file other
//   silos import, such as routes.tsx or settings.ts, is shared.
// - A shared file, or any file not listed here, runs every e2e job: when in doubt, test everything.
// - The smoke spec (e2e/smoke.spec.ts, @smoke) runs in its own `smoke` job on every PR, so it isn't picked here.
// The silo of each file comes from src/README.md and lib/README.md (Files by silo). Keep the two in step.

import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export type Affected = {
  /** typecheck, unit and build */
  app: boolean;
  /** e2e matrix entries: silo tags, plus "untagged" when everything runs */
  e2e: string[];
  visual: boolean;
  cargo: boolean;
  /** one line per file: what it triggered and why */
  reasons: string[];
};

export const SILO_TAGS = [
  '@train',
  '@shell',
  '@profile',
  '@library',
  '@splits',
  '@first-run',
  '@results',
  '@github-sync',
  '@chat',
];

// Exact paths owned by one silo's e2e tag.
export const SILO_FILES: Record<string, string[]> = {
  '@train': ['e2e/train.spec.ts'],
  '@results': ['e2e/results.spec.ts'],
  '@library': ['e2e/library.spec.ts'],
  '@splits': ['e2e/splits.spec.ts'],
  '@first-run': ['e2e/first-run.spec.ts'],
  '@profile': ['e2e/profile.spec.ts'],
  '@shell': ['e2e/shell.spec.ts'],
  '@github-sync': ['e2e/github-sync.spec.ts'],
  '@chat': ['e2e/chat.spec.ts'],
};

const SILO_OF = new Map(Object.entries(SILO_FILES).flatMap(([tag, files]) => files.map(f => [f, tag] as const)));

// New code (cleanup epic #41): each folder under src/features/ (and the app shell) is one feature and runs its own e2e job, with no list
// of files to keep up to date. Lint forbids a feature importing another, so a folder prefix is enough.
export const FEATURE_DIRS: Record<string, string> = {
  'src/features/train/': '@train',
  'src/features/results/': '@results',
  'src/features/library/': '@library',
  'src/features/splits/': '@splits',
  'src/features/first-run/': '@first-run',
  'src/features/profile/': '@profile',
  'src/features/about/': '@shell',
  'src/features/more/': '@shell',
  'src/app/shell/': '@shell',
  'src/features/sync/': '@github-sync',
  'src/features/chat-settings/': '@chat',
  'src/features/developer/': '@shell',
};
// Shell files that reach into other features (first run, chat, sync) are not covered by the @shell spec alone: they stay
// unmapped, so a change runs every e2e job.
export const SHELL_FANOUT = [
  'src/app/shell/Shell.tsx',
  'src/app/shell/FirstRunGate.tsx',
  'src/app/shell/useFirstRunState.ts',
  'src/app/shell/ScreenOutlet.tsx',
  'src/app/shell/ShellLayout.tsx',
  'src/app/shell/useShellState.ts',
];
const featureOf = (f: string) =>
  SHELL_FANOUT.includes(f) ? undefined : Object.entries(FEATURE_DIRS).find(([dir]) => f.startsWith(dir))?.[1];
// Tests next to the code (src/**/*.test.ts(x), lib/**/*.test.ts) need typecheck, unit and build, like test/.
const isColocatedTest = (f: string) => (f.startsWith('src/') || f.startsWith('lib/')) && /\.test\.tsx?$/.test(f);

// Not every .md: sample-data/ holds the markdown the demo (and so every e2e test) runs on, so nothing under it is docs,
// not even a README.md (src/data/sample.ts bundles every .md there).
const isDocs = (f: string) =>
  !f.startsWith('sample-data/') &&
  (f === 'README.md' ||
    f.endsWith('/README.md') ||
    f === 'CONTRIBUTING.md' ||
    f === 'AGENTS.md' ||
    f === 'CLAUDE.md' ||
    f.startsWith('docs/') ||
    f.startsWith('.claude/') ||
    f === 'LICENSE');
// No app code reads them. The lint job's `change file` step (scripts/changes.ts require) parses every one.
const isChangeFile = (f: string) => /^change\/[^/]+\.json$/.test(f);
// Only the lint job reads it.
const isLintConfig = (f: string) =>
  f === 'eslint.config.js' || f.startsWith('eslint-rules/') || f === 'prettier.config.js' || f === '.prettierignore';
// Release plumbing: the release and updater-manifest workflows and the scripts only they call. No app code imports
// them (scripts/changes.ts imports release-version.ts, and that is tooling), so unit tests are all they need.
const RELEASE_ONLY = [
  '.github/workflows/release.yml',
  '.github/workflows/updater-manifest.yml',
  'scripts/find-apk.ts',
  'scripts/apk-signer.ts',
  'scripts/release-version.ts',
  'scripts/updater-manifest.ts',
];
const isReleaseOnly = (f: string) => RELEASE_ONLY.includes(f);
const isCargo = (f: string) => f.startsWith('src-tauri/') || f === 'scripts/with-cargo.sh';
const isUnitOnly = (f: string) => f.startsWith('test/');
// The accessibility scan (e2e/a11y/) runs as a step of the visual job, so it goes with it.
const isVisualOnly = (f: string) => f.startsWith('e2e/visual/') || f.startsWith('e2e/a11y/');
// The `smoke` job runs it on every PR anyway; typecheck still needs to see it.
export const SMOKE_SPEC = 'e2e/smoke.spec.ts';
// The CI definition itself and the tool versions: everything runs, cargo included.
const isEverything = (f: string) =>
  f === '.github/workflows/check.yml' ||
  f.startsWith('.github/actions/') ||
  f === 'scripts/ci-affected.ts' ||
  f === 'package.json' ||
  f === 'pnpm-lock.yaml' ||
  f === 'pnpm-workspace.yaml' ||
  f === '.pnpmfile.cjs' ||
  f === '.nvmrc';

export function affected(files: string[]): Affected {
  const tags = new Set<string>();
  let all = false;
  const out: Affected = { app: false, e2e: [], visual: false, cargo: false, reasons: [] };
  const why = (f: string, what: string) => out.reasons.push(`${f}: ${what}`);

  for (const f of files.map(x => x.trim()).filter(Boolean)) {
    if (isDocs(f)) {
      why(f, 'docs or editor config, lint only');
    } else if (isChangeFile(f)) {
      why(f, 'change file, lint only');
    } else if (isLintConfig(f)) {
      why(f, 'lint config, lint only');
    } else if (isReleaseOnly(f)) {
      out.app = true;
      why(f, 'release plumbing, typecheck/unit/build');
    } else if (isEverything(f)) {
      all = true;
      out.cargo = true;
      why(f, 'CI or toolchain, everything');
    } else if (isCargo(f)) {
      out.cargo = true;
      why(f, 'native shell, cargo check');
    } else if (isUnitOnly(f) || isColocatedTest(f)) {
      out.app = true;
      why(f, 'unit tests, typecheck/unit/build');
    } else if (f === SMOKE_SPEC) {
      out.app = true;
      why(f, 'smoke spec, runs in the smoke job on every PR; typecheck/unit/build');
    } else if (isVisualOnly(f)) {
      out.app = true;
      out.visual = true;
      why(f, 'visual tests or baselines, visual');
    } else if (featureOf(f)) {
      const tag = featureOf(f) as string;
      tags.add(tag);
      why(f, `feature folder, e2e ${tag}`);
    } else if (SILO_OF.has(f)) {
      const tag = SILO_OF.get(f) as string;
      tags.add(tag);
      why(f, `silo file, e2e ${tag}`);
    } else {
      all = true;
      why(f, 'shared or not mapped to a silo, every e2e job');
    }
  }

  if (all) {
    out.e2e = [...SILO_TAGS, 'untagged'];
  } else if (tags.size > 0) {
    tags.add('@shell');
    out.e2e = SILO_TAGS.filter(t => tags.has(t));
  }
  if (out.e2e.length > 0) {
    out.app = true;
    out.visual = true;
  }
  return out;
}

// Few e2e jobs, not one per silo: each job costs about 40 s of container start and install, and the repo has 20
// runner slots shared by every PR. Each bucket runs its silos one after another (docs/ci.md).
export const E2E_BUCKETS = [
  ['@train', '@results'],
  ['@shell', '@profile', '@chat'],
  ['@library', '@splits', '@first-run', '@github-sync', 'untagged'],
];

export type E2eGroup = { name: string; silos: string };

// The e2e matrix: the affected tags that are in each bucket, as `group-N`; a tag in no bucket runs in `group-extra`.
export function e2eGroups(e2e: string[]): E2eGroup[] {
  const groups = E2E_BUCKETS.map((b, i) => ({ name: `group-${i + 1}`, tags: b.filter(t => e2e.includes(t)) }))
    .filter(g => g.tags.length > 0)
    .map(g => ({ name: g.name, silos: g.tags.join(' ') }));
  const extra = e2e.filter(t => !E2E_BUCKETS.flat().includes(t));
  if (extra.length > 0) groups.push({ name: 'group-extra', silos: extra.join(' ') });
  return groups;
}

// The `changes` job's outputs, one `key=value` line each; e2e is the JSON list of groups its matrix reads.
export function githubOutputs(a: Affected): string {
  return (
    [`app=${a.app}`, `visual=${a.visual}`, `cargo=${a.cargo}`, `e2e=${JSON.stringify(e2eGroups(a.e2e))}`].join('\n') +
    '\n'
  );
}

// Markdown for the run's summary page: which jobs run and, collapsed, why.
export function summary(a: Affected): string {
  return (
    [
      '### Jobs this PR runs',
      '',
      `- typecheck, unit, build: ${a.app}`,
      `- e2e: ${a.e2e.join(', ') || 'none'}`,
      `- visual: ${a.visual}`,
      `- cargo check: ${a.cargo}`,
      '',
      '<details><summary>Why</summary>',
      '',
      ...a.reasons.map(r => `- ${r}`),
      '',
      '</details>',
    ].join('\n') + '\n'
  );
}

// CLI: changed file names on stdin, JSON on stdout; --github also writes the job outputs and summary.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  const a = affected(input.split('\n'));
  if (process.argv.includes('--github')) {
    const { GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
    if (!GITHUB_OUTPUT || !GITHUB_STEP_SUMMARY) {
      console.error('--github needs GITHUB_OUTPUT and GITHUB_STEP_SUMMARY set');
      process.exit(1);
    }
    appendFileSync(GITHUB_OUTPUT, githubOutputs(a));
    appendFileSync(GITHUB_STEP_SUMMARY, summary(a));
    console.log(JSON.stringify(a, null, 2));
  } else {
    console.log(JSON.stringify(a));
  }
}
