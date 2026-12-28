// Which checks a change needs, from the files it changes. Used by the `changes` job in .github/workflows/check.yml,
// for PRs and for pushes to main alike, and by the label run of screenshots.yml.
//
//   git diff --name-only --no-renames <base> HEAD | node scripts/ci-affected.ts [--github | --screenshots]
//
// Run it from the repository root: it reads the imports of the checked-out tree. Prints JSON (Affected). With --github
// it also appends the job outputs (githubOutputs) to $GITHUB_OUTPUT and the "Jobs this run needs" summary to
// $GITHUB_STEP_SUMMARY. With --screenshots it appends the sizes and screens to remake instead (screenshotOutputs).
//
// The rule: run what the change can reach, and when that can't be worked out, run it.
// - A changed source file is followed up through the files that import it. It stops at a feature's route module, or at
//   a place listed in MOUNTS, which names the silos it can be seen from. Reaching src/main.tsx means everything.
// - So a file in lib/ or src/shared/ runs only the features that really use it, and no list of files can go stale.
// - A file no import reaches (sample data, config, an asset) runs everything, apart from the kinds listed below.
// - Docs, change files and lint config need lint, plus the unit tests that read files from disk.
// - Screenshots are compared at every size for the silos reached. A change to baselines alone compares just those.
// - The smoke spec and `build` run when the app bundle can change.

import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';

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
const ALL_E2E = [...SILO_TAGS, 'untagged'];

// Each folder under src/features/ (and the app shell) is one feature. A new folder that isn't here runs everything.
export const FEATURE_DIRS: Record<string, string> = {
  'src/features/train/': '@train',
  'src/features/results/': '@results',
  'src/features/library/': '@library',
  'src/features/splits/': '@splits',
  'src/features/first-run/': '@first-run',
  'src/features/profile/': '@profile',
  'src/features/about/': '@shell',
  'src/features/more/': '@shell',
  'src/features/sync/': '@github-sync',
  'src/features/chat/': '@chat',
  'src/features/chat-settings/': '@chat',
  'src/features/developer/': '@shell',
};

// Feature components that the shell or the router mounts on screens the feature doesn't own, and where each can be
// seen. Anything else the shell imports from a feature (the coach button, the sidebar) is on every screen.
export const MOUNTS: Record<string, string[]> = {
  'src/features/chat/ChatFrame.tsx': ['@chat'],
  'src/features/first-run/FirstRun.tsx': ['@first-run'],
  'src/features/sync/GitHubSetup.tsx': ['@github-sync', '@first-run'],
  'src/features/sync/SettingsSyncLink.tsx': ['@github-sync', '@profile'],
  'src/features/library/ExercisePeekContainer.tsx': ['@library', '@train', '@splits'],
  'src/features/train/DayView.tsx': ['@train', '@results'],
};

// Parts of a mounted feature that wrap every screen, open or not: a change to one is seen everywhere.
export const WRAPPERS = ['src/features/chat/ChatFrame.tsx', 'src/features/chat/useChatFrameStyles.styles.ts'];

// Silos whose specs and screenshots show another silo's screens: Results opens Train's day view, the coach's shots sit
// over Train, and the popular splits guide (under Splits) is a first-run file.
export const ALSO: Record<string, string[]> = {
  '@train': ['@results', '@chat'],
  '@results': ['@train'],
  '@first-run': ['@splits'],
};

// The screenshot jobs, one per group. test/visual-sizes.test.ts checks they cover e2e/visual/sizes.ts.
export const SIZE_GROUPS = [
  { name: 'phone', sizes: ['phone'] },
  { name: 'more-1', sizes: ['phone-landscape', 'tablet', 'tablet-landscape'] },
  { name: 'more-2', sizes: ['laptop', 'desktop', 'wide'] },
];
const ALL_SIZES = SIZE_GROUPS.flatMap(g => g.sizes);

export type VisualGroup = {
  name: string;
  /** space-separated */
  sizes: string;
  /** Playwright --grep for the screens to compare; empty: every screen */
  grep: string;
  /** also run the accessibility scan, on the same screens */
  a11y: boolean;
};

export type Affected = {
  /** typecheck */
  app: boolean;
  /** 'all', or the test files to run (none when empty) */
  unit: 'all' | string[];
  build: boolean;
  smoke: boolean;
  /** e2e matrix entries: silo tags, plus "untagged" when everything runs */
  e2e: string[];
  visual: VisualGroup[];
  cargo: boolean;
  /** one line per file: what it triggered and why */
  reasons: string[];
};

/** The checked-out tree: `files` are the .ts and .tsx paths, `read` also answers for any other file that exists. */
export type Repo = { files: string[]; exists(path: string): boolean; read(path: string): string };

const CODE_ROOTS = ['src', 'lib', 'e2e', 'test', 'scripts'];

export function diskRepo(): Repo {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(e.name)) files.push(path);
    }
  };
  for (const dir of CODE_ROOTS) if (existsSync(dir)) walk(dir);
  return { files, exists: p => existsSync(p) && statSync(p).isFile(), read: p => readFileSync(p, 'utf8') };
}

// Imports and re-exports that exist at run time (`import type` is erased), with the names they take.
const IMPORT = /^\s*(import|export)\s+(?!type[\s{])([\w*{][^'"]*?)\s+from\s+['"]([^'"]+)['"]/gm;
const STAR = /^\s*export\s+\*\s+from\s+['"]([^'"]+)['"]/gm;
const TYPE_REEXPORT = /^\s*export\s+type\s+[{*][^'"]*?\s+from\s+['"][^'"]+['"]/gm;
const BARE_IMPORT = /(?:^\s*import\s+|\bimport\s*\(\s*(?:\/\*[^*]*\*\/\s*)?|new URL\(\s*)['"]([^'"]+)['"]/gm;

type Graph = {
  /** file -> the files that import it, names followed through re-exports to the file that defines them */
  importers: Map<string, Set<string>>;
  imports: Map<string, Set<string>>;
  /** a file that only re-exports -> what it re-exports */
  barrels: Map<string, string[]>;
};

const names = (clause: string) =>
  clause
    .match(/\{([^}]*)\}/)?.[1]
    ?.split(',')
    .map(n => n.trim())
    .filter(n => n && !n.startsWith('type '))
    .map(n => n.split(/\s+as\s+/) as [string, string?]);

// One graph per tree: reading it is most of the work.
const graphs = new WeakMap<Repo, Graph>();

export function graph(repo: Repo): Graph {
  const built = graphs.get(repo);
  if (built) return built;
  const known = new Set(repo.files);
  const resolve = (from: string, spec: string) => {
    const bare = spec.replace(/\?.*$/, '');
    if (!bare.startsWith('.') && !bare.startsWith('/src/')) return undefined;
    const base = bare.startsWith('/') ? bare.slice(1) : posix.join(posix.dirname(from), bare);
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(
      c => known.has(c) || (c === base && repo.exists(c)),
    );
  };
  const text = new Map(repo.files.map(f => [f, repo.read(f)]));
  // The file an exported name really comes from, or undefined when this file neither defines nor re-exports it.
  const origin = (file: string, name: string, seen = new Set<string>()): string | undefined => {
    if (seen.has(file)) return undefined;
    seen.add(file);
    const source = text.get(file) ?? '';
    if (new RegExp(`^export\\s+(?:async\\s+)?(?:const|let|function\\*?|class|enum)\\s+${name}\\b`, 'm').test(source)) {
      return file;
    }
    for (const m of source.matchAll(IMPORT)) {
      if (m[1] !== 'export') continue;
      const hit = names(m[2]!)?.find(([n, as]) => (as ?? n) === name);
      const target = hit && resolve(file, m[3]!);
      if (target) return origin(target, hit[0], seen) ?? target;
    }
    for (const m of source.matchAll(STAR)) {
      const target = resolve(file, m[1]!);
      const from = target && origin(target, name, seen);
      if (from) return from;
    }
    return undefined;
  };
  const g: Graph = { importers: new Map(), imports: new Map(), barrels: new Map() };
  const edge = (from: string, to: string) => {
    if (!g.imports.has(from)) g.imports.set(from, new Set());
    g.imports.get(from)!.add(to);
    if (!g.importers.has(to)) g.importers.set(to, new Set());
    g.importers.get(to)!.add(from);
  };
  for (const [file, source] of text) {
    const reexports: string[] = [];
    for (const m of source.matchAll(IMPORT)) {
      const target = resolve(file, m[3]!);
      if (!target) continue;
      const taken = names(m[2]!);
      // `import x`, `import * as y` and `export *` take the whole module.
      const whole = !taken || !/^\{[\s\S]*\}$/.test(m[2]!.trim());
      const targets = whole ? [target] : taken.map(([n]) => origin(target, n) ?? target);
      // A re-export is also an edge, so whoever takes a whole barrel still reaches what it passes on.
      if (m[1] === 'export') reexports.push(...targets);
      for (const t of targets) edge(file, t);
    }
    for (const m of source.matchAll(BARE_IMPORT)) {
      const target = resolve(file, m[1]!);
      if (target) edge(file, target);
    }
    if (reexports.length) {
      // `export type … from` is erased, so it doesn't stop a file being only re-exports.
      const rest = source
        .replace(IMPORT, '')
        .replace(STAR, '')
        .replace(TYPE_REEXPORT, '')
        .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      if (/^[\s;]*$/.test(rest)) g.barrels.set(file, reexports);
    }
  }
  graphs.set(repo, g);
  return g;
}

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
const isChangeFile = (f: string) => /^change\/[^/]+\.json$/.test(f);
const isLintConfig = (f: string) =>
  f === 'eslint.config.js' || f.startsWith('eslint-rules/') || f === 'prettier.config.js' || f === '.prettierignore';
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
const isCargo = (f: string) => f.startsWith('src-tauri/') || f === 'scripts/with-cargo.sh';
// Repository upkeep no app code or browser test reads: the other workflows, GitHub settings and shell scripts.
const isUpkeep = (f: string) =>
  f.startsWith('.github/') || f === '.gitignore' || (f.startsWith('scripts/') && !/\.tsx?$/.test(f));
const isTest = (f: string) => /\.test\.tsx?$/.test(f);
// A test that reads files from disk, or takes them by pattern, can break from a change no import shows.
const READS_FILES = /node:fs|node:child_process|import\.meta\.glob|\?raw['"]/;
export const SMOKE_SPEC = 'e2e/smoke.spec.ts';
const SHOT = /^e2e\/visual\/__screenshots__\/([^/]+)\/(.+)-(light|dark-left)\.png$/;

const featureOf = (f: string) => Object.entries(FEATURE_DIRS).find(([dir]) => f.startsWith(dir))?.[1];

/** Where a change to `file` can be seen: silos, the app as a whole, or the Playwright specs that import it. */
function reach(file: string, g: Graph) {
  const found = { silos: new Set<string>(), everywhere: false, app: false, e2e: new Set<string>() };
  // A barrel stands for everything it re-exports.
  const queue = [file, ...(g.barrels.get(file) ?? [])];
  const seen = new Set(queue);
  while (queue.length > 0) {
    const at = queue.pop()!;
    if (at.startsWith('src/') && !isTest(at)) {
      const silo = featureOf(at);
      if (silo) found.silos.add(silo);
      if (at === 'src/main.tsx') found.everywhere = true;
    }
    if (at.startsWith('e2e/')) found.e2e.add(at);
    for (const up of g.importers.get(at) ?? []) {
      // Tests are picked by their own imports, and stories are not part of the app.
      if (isTest(up) || /\.stories\.tsx?$/.test(up) || up.startsWith('test/')) continue;
      const fromShell = up === 'src/routes.tsx' || up.startsWith('src/app/');
      if (fromShell && MOUNTS[at]) {
        MOUNTS[at].forEach(s => found.silos.add(s));
        found.app = true;
      } else if (up === 'src/routes.tsx' && /^src\/features\/[^/]+\/routes\.tsx$/.test(at)) {
        found.app = true;
      } else if (!seen.has(up)) {
        seen.add(up);
        queue.push(up);
      }
    }
  }
  if (found.everywhere) found.app = true;
  return found;
}

/** The unit tests that import a changed file, however indirectly, and every test that reads files. */
function unitTests(changed: string[], g: Graph, repo: Repo) {
  const set = new Set(changed);
  return repo.files.filter(test => {
    if (!isTest(test)) return false;
    const queue = [test];
    const seen = new Set(queue);
    while (queue.length > 0) {
      const at = queue.pop()!;
      if (set.has(at)) return true;
      if (at === test && READS_FILES.test(repo.read(at))) return true;
      for (const next of g.imports.get(at) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return false;
  });
}

export function affected(changed: string[], repo: Repo = diskRepo()): Affected {
  const files = changed.map(x => x.trim()).filter(Boolean);
  const g = graph(repo);
  const out: Affected = {
    app: false,
    unit: [],
    build: false,
    smoke: false,
    e2e: [],
    visual: [],
    cargo: false,
    reasons: [],
  };
  const why = (f: string, what: string) => out.reasons.push(`${f}: ${what}`);
  const silos = new Set<string>();
  const specs = new Set<string>(); // silos whose spec or helpers changed: e2e only, the screens are the same
  const shots = new Map<string, Set<string>>(); // size -> test titles, for baseline-only changes
  let allE2e = false;
  let allVisual = false;
  let allUnit = false;
  const bundle = () => {
    out.build = true;
    out.smoke = true;
  };
  const everything = () => {
    allE2e = allVisual = allUnit = true;
    out.app = true;
    bundle();
  };

  for (const f of files) {
    const shot = f.match(SHOT);
    if (isDocs(f)) {
      why(f, 'docs or editor config, lint and file-reading tests');
    } else if (isChangeFile(f) || isLintConfig(f)) {
      why(f, 'lint only');
    } else if (isEverything(f)) {
      everything();
      out.cargo = true;
      why(f, 'CI or toolchain, everything');
    } else if (isCargo(f)) {
      out.cargo = true;
      why(f, 'native shell, cargo check');
    } else if (isUpkeep(f)) {
      why(f, 'repository upkeep, file-reading tests');
    } else if (shot && ALL_SIZES.includes(shot[1]!)) {
      const [, size, name, mode] = shot;
      shots.set(size!, (shots.get(size!) ?? new Set()).add(`${name} ${mode}`));
      why(f, `baseline, that screen at ${size}`);
    } else if (f.startsWith('e2e/visual/')) {
      allVisual = true;
      out.app = true;
      why(f, 'screenshot tests, every screen at every size');
    } else if (!CODE_ROOTS.some(r => f.startsWith(`${r}/`)) || !(/\.tsx?$/.test(f) || g.importers.has(f))) {
      if (f.endsWith('.md') && CODE_ROOTS.some(r => f.startsWith(`${r}/`))) {
        allUnit = true;
        why(f, 'test data, every unit test');
      } else {
        everything();
        why(f, "can't tell what reads it, everything");
      }
    } else if (isTest(f) || f.startsWith('test/')) {
      out.app = true;
      why(f, 'unit tests, typecheck and unit');
    } else if (/\.stories\.tsx?$/.test(f)) {
      out.app = true;
      why(f, 'stories, typecheck and unit');
    } else if (f === SMOKE_SPEC) {
      out.app = out.smoke = true;
      why(f, 'smoke spec');
    } else {
      out.app = true;
      const r = reach(f, g);
      const spec = (s: string) => s.match(/^e2e\/([\w-]+)\.spec\.ts$/);
      if (!repo.exists(f)) {
        const silo = featureOf(f);
        if (silo) {
          bundle();
          silos.add(silo);
          why(f, `deleted from a feature, ${silo}`);
        } else if (f.startsWith('scripts/')) {
          why(f, 'deleted script, typecheck and unit');
        } else {
          everything();
          why(f, 'deleted, everything');
        }
      } else if (r.everywhere || WRAPPERS.includes(f)) {
        everything();
        why(f, 'reaches the whole app, everything');
      } else if (f.startsWith('e2e/')) {
        const users = [...r.e2e].map(s => spec(s)?.[1]).filter(s => s !== undefined);
        if (users.includes('a11y')) allVisual = true;
        if ([...r.e2e].some(s => s.startsWith('e2e/visual/') || s.startsWith('e2e/a11y/'))) allVisual = true;
        if (users.includes('smoke')) out.smoke = true;
        for (const u of users) {
          if (SILO_TAGS.includes(`@${u}`)) specs.add(`@${u}`);
          else if (u !== 'smoke' && u !== 'a11y') allE2e = true;
        }
        why(f, `end-to-end code, ${users.join(', ') || 'the specs that import it'}`);
      } else if (r.silos.size > 0) {
        bundle();
        r.silos.forEach(s => silos.add(s));
        why(f, `used by ${[...r.silos].join(', ')}`);
      } else if (r.app) {
        everything();
        why(f, 'part of the app but no silo, everything');
      } else {
        why(f, 'not part of the app, typecheck and unit');
      }
    }
  }

  for (const s of [...silos]) (ALSO[s] ?? []).forEach(a => silos.add(a));

  if (allE2e) out.e2e = ALL_E2E;
  else if (silos.size + specs.size > 0) {
    out.e2e = SILO_TAGS.filter(t => silos.has(t) || specs.has(t) || t === '@shell');
  }

  const code = allVisual || silos.size > 0;
  const grep = allVisual ? '' : SILO_TAGS.filter(t => silos.has(t)).join('|');
  out.visual = SIZE_GROUPS.flatMap(group => {
    if (code) return [{ name: group.name, sizes: group.sizes.join(' '), grep, a11y: group.name === 'phone' }];
    const sizes = group.sizes.filter(s => shots.has(s));
    if (sizes.length === 0) return [];
    const titles = [...new Set(sizes.flatMap(s => [...shots.get(s)!]))].sort();
    return [{ name: group.name, sizes: sizes.join(' '), grep: ` (${titles.join('|')})( @|$)`, a11y: false }];
  });

  if (allUnit) out.unit = 'all';
  else if (files.some(f => !isChangeFile(f) && !isLintConfig(f))) {
    out.unit = unitTests(files, g, repo);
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

const unitArgs = (unit: Affected['unit']) => (unit === 'all' ? 'all' : unit.join(' '));
const lines = (pairs: Record<string, unknown>) =>
  Object.entries(pairs)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';

// The `changes` job's outputs, one `key=value` line each; e2e and visual are the JSON lists their matrices read.
export function githubOutputs(a: Affected): string {
  return lines({
    app: a.app,
    unit: unitArgs(a.unit),
    build: a.build,
    smoke: a.smoke,
    visual: JSON.stringify(a.visual),
    cargo: a.cargo,
    e2e: JSON.stringify(e2eGroups(a.e2e)),
  });
}

/** What the `automation/update-screenshots` label remakes: the affected sizes and screens, or everything if none are. */
export function screenshotOutputs(a: Affected): string {
  const sizes = a.visual.flatMap(g => g.sizes.split(' '));
  return lines({ wanted: sizes.join(' ') || 'all', screens: a.visual[0]?.grep ?? '' });
}

// Markdown for the run's summary page: which jobs run and, collapsed, why.
export function summary(a: Affected): string {
  const unit = a.unit === 'all' ? 'all' : `${a.unit.length} files`;
  return (
    [
      '### Jobs this run needs',
      '',
      `- typecheck: ${a.app}`,
      `- unit: ${unit}`,
      `- build: ${a.build}`,
      `- smoke: ${a.smoke}`,
      `- e2e: ${a.e2e.join(', ') || 'none'}`,
      `- visual: ${a.visual.map(v => `${v.sizes} (${v.grep.trim() || 'every screen'})`).join('; ') || 'none'}`,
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

// CLI: changed file names on stdin, JSON on stdout.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  const a = affected(input.split('\n'));
  const mode = process.argv[2];
  if (mode === '--github' || mode === '--screenshots') {
    const { GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
    if (!GITHUB_OUTPUT || !GITHUB_STEP_SUMMARY) {
      console.error(`${mode} needs GITHUB_OUTPUT and GITHUB_STEP_SUMMARY set`);
      process.exit(1);
    }
    appendFileSync(GITHUB_OUTPUT, mode === '--github' ? githubOutputs(a) : screenshotOutputs(a));
    appendFileSync(GITHUB_STEP_SUMMARY, summary(a));
    console.log(JSON.stringify(a, null, 2));
  } else {
    console.log(JSON.stringify(a));
  }
}
