// Which CI jobs a PR needs, from the files it changes. Used by the `changes` job in .github/workflows/check.yml.
//
//   git diff --name-only <base> HEAD | node scripts/ci-affected.ts [--github]
//
// Prints JSON: { app, e2e, visual, cargo, reasons }. With --github it also appends the job outputs (githubOutputs) to
// $GITHUB_OUTPUT and the "Jobs this PR runs" summary (summary) to $GITHUB_STEP_SUMMARY. Without it nothing else
// changes: the workflow runs the base branch's copy, so open PRs keep calling it the old way until #114.
// - Docs and editor config (markdown, docs/, .claude/) need nothing beyond lint.
// - A file owned by one silo runs that silo's e2e job, plus @shell (navigation crosses every screen) and visual.
//   Only files used inside their own silo are listed (test/ci-affected.test.ts checks the imports); a file other
//   silos import, such as Page.tsx or settings.ts, is shared.
// - A shared file, or any file not listed here, runs every e2e job: when in doubt, test everything.
// - A story (`*.stories.ts(x)`), a docs page (`*.mdx`) or `.storybook/`: typecheck, unit, build and visual, which builds
//   Storybook and screenshots the stories (e2e/visual/stories.visual.ts). No silo e2e.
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
  '@train': [
    'src/Workout.tsx',
    'src/TodayPlan.tsx',
    'src/OneOff.tsx',
    'src/LogSet.tsx',
    'src/components/SessionSheet.tsx',
    'src/components/ExerciseRow.tsx',
    'src/components/SetCell.tsx',
    'e2e/train.spec.ts',
  ],
  '@results': [
    'src/HistoryScreen.tsx',
    'src/pages/ReviewPage.tsx',
    'src/components/Analysis.tsx',
    'src/components/ReviewLifts.tsx',
    'src/components/Proposals.tsx',
    'e2e/results.spec.ts',
  ],
  '@library': ['src/ExercisesScreen.tsx', 'e2e/library.spec.ts'],
  '@splits': ['src/SessionsScreen.tsx', 'e2e/splits.spec.ts'],
  '@first-run': ['src/Wizard.tsx', 'e2e/first-run.spec.ts'],
  '@profile': ['src/ProfileScreen.tsx', 'src/SettingsScreen.tsx', 'e2e/profile.spec.ts'],
  '@shell': ['src/AboutScreen.tsx', 'e2e/shell.spec.ts'],
  '@github-sync': ['e2e/github-sync.spec.ts'],
  '@chat': ['e2e/chat.spec.ts'],
};

const SILO_OF = new Map(Object.entries(SILO_FILES).flatMap(([tag, files]) => files.map(f => [f, tag] as const)));

// New code (cleanup epic #41): each folder under src/features/ is one feature and runs its own e2e job, with no list
// of files to keep up to date. Lint forbids a feature importing another, so a folder prefix is enough.
export const FEATURE_DIRS: Record<string, string> = {
  'src/features/train/': '@train',
  'src/features/results/': '@results',
  'src/features/library/': '@library',
  'src/features/splits/': '@splits',
  'src/features/first-run/': '@first-run',
  'src/features/profile/': '@profile',
  'src/features/about/': '@shell',
  'src/features/sync/': '@github-sync',
  'src/features/chat-settings/': '@chat',
  'src/features/developer/': '@shell',
};
const featureOf = (f: string) => Object.entries(FEATURE_DIRS).find(([dir]) => f.startsWith(dir))?.[1];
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
// Only the lint job reads it.
const isLintConfig = (f: string) =>
  f === 'eslint.config.js' || f.startsWith('eslint-rules/') || f === 'prettier.config.js' || f === '.prettierignore';
const isCargo = (f: string) => f.startsWith('src-tauri/') || f === 'scripts/with-cargo.sh';
const isUnitOnly = (f: string) => f.startsWith('test/');
const isVisualOnly = (f: string) => f.startsWith('e2e/visual/');
// Stories, their docs pages and Storybook's config: only the Storybook build and its screenshots (the `visual` jobs,
// which build Storybook once in the `storybook` job) read them, so no silo's e2e runs. src/ui/ files are not in this
// list: every screen uses them.
const isStoryOnly = (f: string) => /\.(stories\.(ts|tsx)|mdx)$/.test(f) || f.startsWith('.storybook/');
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
    } else if (isLintConfig(f)) {
      why(f, 'lint config, lint only');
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
    } else if (isStoryOnly(f)) {
      out.app = true;
      out.visual = true;
      why(f, 'story, docs page or Storybook config, typecheck/unit/build and visual (stories screenshots)');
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

// The `changes` job's outputs, one `key=value` line each; e2e is the JSON list its matrix reads.
export function githubOutputs(a: Affected): string {
  return [`app=${a.app}`, `visual=${a.visual}`, `cargo=${a.cargo}`, `e2e=${JSON.stringify(a.e2e)}`].join('\n') + '\n';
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
