// Code rules from AGENTS.md that ESLint can't check file by file (cleanup epic #41), and a check that each lint rule
// for the Code rules reports code that breaks it (#66). The Guard rails table in docs/conventions.md links here.
import { ESLint } from 'eslint';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const NEW_CODE = ['src/app', 'src/ui', 'src/shared', 'src/features'];

function filesUnder(dir: string): string[] {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) {
    return [];
  }
  return readdirSync(abs).flatMap(name => {
    const path = join(dir, name);
    return statSync(join(ROOT, path)).isDirectory() ? filesUnder(path) : [path];
  });
}

const sources = NEW_CODE.flatMap(filesUnder).filter(f => /\.tsx?$/.test(f));

/** The feature a file belongs to: src/features/<name>/… → <name>. */
const featureOf = (file: string) => /^src\/features\/([^/]+)\//.exec(file)?.[1];

/** Relative imports of a file, resolved to repo paths. */
function importsOf(file: string): string[] {
  const text = readFileSync(join(ROOT, file), 'utf8');
  return [
    ...text.matchAll(/(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g),
  ].map(m => relative(ROOT, resolve(join(ROOT, dirname(file)), m[1] ?? m[2] ?? '')).replaceAll('\\', '/'));
}

/** Every leaf of a strings object is a string or a function (named params in, string out). */
function badLeaves(value: unknown, path: string): string[] {
  if (typeof value === 'string') {
    return [];
  }
  if (typeof value === 'function') {
    // One named-params object, or nothing: maps one to one onto an ICU message.
    return value.length <= 1 ? [] : [`${path} (takes ${value.length} arguments, not one named-params object)`];
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, v]) => badLeaves(v, `${path}.${key}`));
  }
  return [path];
}

describe('code rules', () => {
  it('a feature never imports another feature', () => {
    const leaks = sources.flatMap(file => {
      const own = featureOf(file);
      if (own === undefined) {
        return []; // app/ imports features by design; ui/ and shared/ importing one is ESLint's boundary rule
      }
      return importsOf(file)
        .filter(target => featureOf(`${target}/`) !== undefined && featureOf(`${target}/`) !== own)
        .map(target => `${file} imports ${target}`);
    });
    expect(leaks).toEqual([]);
  });

  it('strings.ts files hold only strings and functions', async () => {
    const stringFiles = sources.filter(f => /(^|\/)strings\.ts$/.test(f));
    for (const file of stringFiles) {
      const mod = (await import(pathToFileURL(join(ROOT, file)).href)) as Record<string, unknown>;
      expect(badLeaves(mod, file), `${file}: every value is a string or a function`).toEqual([]);
    }
  });

  it('every hook and pure-function file has a test next to it', () => {
    const untested = sources.filter(file => {
      const name = basename(file);
      if (/\.(test|styles)\.tsx?$|(^|\/)(strings|index|types)\.ts$|Context\.ts$|\.d\.ts$/.test(name)) {
        return false;
      }
      const isHook = /^use[A-Z]/.test(name);
      const isLogic = name.endsWith('.ts');
      const stem = file.replace(/\.tsx?$/, '');
      return (
        (isHook || isLogic) && !existsSync(join(ROOT, `${stem}.test.ts`)) && !existsSync(join(ROOT, `${stem}.test.tsx`))
      );
    });
    expect(untested, 'Code rule 9: logic in pure functions and hooks, each with a test next to it').toEqual([]);
  });

  it('checks itself: catches a cross-feature import and a bad strings value', () => {
    expect(featureOf('src/features/train/x.ts')).toBe('train');
    expect(featureOf('src/shared/x.ts')).toBeUndefined();
    expect(badLeaves({ a: 'x', b: () => 'y', c: { d: 3 } }, 'strings')).toEqual(['strings.c.d']);
    expect(badLeaves({ f: (a: string, b: string) => a + b }, 'strings')).toHaveLength(1);
  });
});

// Each lint rule that enforces a Code rule, fed code that breaks it, at a path in new code. Type-aware rules are off
// here: the probe files don't exist, so TypeScript's project can't load them; lint itself runs them on real files.
const TYPE_AWARE = [
  '@typescript-eslint/no-deprecated',
  '@typescript-eslint/no-floating-promises',
  '@typescript-eslint/no-misused-promises',
  '@typescript-eslint/consistent-type-imports',
  '@fluentui/ban-context-export',
];
const eslint = new ESLint({
  cwd: ROOT,
  overrideConfig: [
    {
      files: ['**/*.{ts,tsx}'],
      languageOptions: { parserOptions: { projectService: false, project: null } },
      rules: Object.fromEntries(TYPE_AWARE.map(rule => [rule, 'off'])),
    },
  ],
});

/** Each report as `rule: message`, so a probe can name the one entry of a rule (a selector, a ban) it tests. */
async function reports(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(m => `${m.ruleId ?? ''}: ${m.message}`);
}

const component = (body: string, head = '') =>
  `import * as React from 'react';\n${head}\nexport function Probe({ className }: { className?: string }) {\n${body}\n}\n`;

const TSX = 'src/features/probe/Probe.tsx';
const STYLES = 'src/features/probe/useProbeStyles.styles.ts';
const style = (value: string) => `export const styles = { root: { margin: '${value}' } };`;

/** `message`: a fragment only that entry's message has, for rules with several entries. */
const PROBES: { name: string; rule: string; message?: string; file: string; code: string }[] = [
  { name: 'style prop', rule: 'react/forbid-dom-props', file: TSX, code: component('return <div style={{}} />;') },
  { name: 'hex colour', rule: 'no-restricted-syntax', message: 'Fluent token', file: STYLES, code: style('#ffffff') },
  { name: 'px', rule: 'no-restricted-syntax', message: 'Fluent token', file: STYLES, code: style('4px') },
  { name: 'rem', rule: 'no-restricted-syntax', message: 'Fluent token', file: STYLES, code: style('1rem') },
  { name: 'ms', rule: 'no-restricted-syntax', message: 'Fluent token', file: STYLES, code: style('200ms') },
  { name: 'JSX text', rule: 'react/jsx-no-literals', file: TSX, code: component('return <div>Hello</div>;') },
  {
    name: 'text prop',
    rule: 'no-restricted-syntax',
    message: 'strings.ts',
    file: TSX,
    code: component('return <img alt="Hello" />;'),
  },
  {
    name: 'raw control',
    rule: 'react/forbid-elements',
    file: TSX,
    code: component('return <button type="button" />;'),
  },
  {
    name: 'className first',
    rule: 'tallylift/class-name-last',
    file: TSX,
    code: component(
      "return <div className={mergeClasses(className, 'x')} />;",
      "import { mergeClasses } from '@fluentui/react-components';",
    ),
  },
  {
    name: 'await',
    rule: 'tallylift/state-in-state-hooks',
    file: TSX,
    code: component('void (async () => { await Promise.resolve(); })();\nreturn null;'),
  },
  {
    name: 'try',
    rule: 'tallylift/state-in-state-hooks',
    file: 'src/features/probe/probeLogic.ts',
    code: 'export function f() {\n  try {\n    return 1;\n  } catch {\n    return 0;\n  }\n}\n',
  },
  {
    name: 'useStore()',
    rule: 'tallylift/state-in-state-hooks',
    file: 'src/features/probe/probeLogic.ts',
    code: 'declare function useStore(): unknown;\nexport const s = () => useStore();',
  },
  {
    name: 'lib/store import',
    rule: 'tallylift/state-in-state-hooks',
    file: 'src/features/probe/probeLogic.ts',
    code: "import { openStore } from '../../../lib/store';\nexport const x = openStore;",
  },
  {
    name: 'React.createContext',
    rule: 'no-restricted-properties',
    message: 'react-context-selector',
    file: 'src/features/probe/probeContext.ts',
    code: "import * as React from 'react';\nexport const c = React.createContext(undefined);",
  },
  {
    name: 'two components',
    rule: 'react/no-multi-comp',
    file: TSX,
    code: component('return null;') + 'export function Other() {\n  return null;\n}\n',
  },
  {
    name: 'nested map in JSX',
    rule: 'tallylift/no-nested-map',
    file: TSX,
    code: component('return <ul>{[[1]].map(r => <li key={1}>{r.map(c => <b key={c}>{c}</b>)}</li>)}</ul>;'),
  },
  {
    name: 'nested map returned directly',
    rule: 'tallylift/no-nested-map',
    file: TSX,
    code: component('return [[1]].map(r => <li key={1}>{r.map(c => <b key={c}>{c}</b>)}</li>);'),
  },
  {
    name: 'nested map in a fragment',
    rule: 'tallylift/no-nested-map',
    file: TSX,
    code: component(
      'return <>{[[1]].map(r => <React.Fragment key={1}>{r.map(c => <b key={c}>{c}</b>)}</React.Fragment>)}</>;',
    ),
  },
  {
    name: 'nested map in the callback',
    rule: 'tallylift/no-nested-map',
    file: TSX,
    code: component('return <ul>{[[1]].map(r => r.map(c => <b key={c}>{c}</b>))}</ul>;'),
  },
  {
    name: 'long component file',
    rule: 'max-lines',
    file: TSX,
    code: component(`${'const a = 1;\n'.repeat(160)}return null;`),
  },
  {
    name: 'feature imports app',
    rule: 'no-restricted-imports',
    message: 'Nothing imports app/',
    file: TSX,
    code: "import { routes } from '../../app/routes';\nexport const r = routes;",
  },
  {
    name: 'ui imports strings',
    rule: 'no-restricted-imports',
    message: 'ui/ has no strings',
    file: 'src/ui/Probe/Probe.tsx',
    code: "import { strings } from './strings';\nexport const s = strings;",
  },
  {
    name: 'ui imports lib',
    rule: 'no-restricted-imports',
    message: 'no data access',
    file: 'src/ui/Probe/Probe.tsx',
    code: "import { parse } from '../../../lib/parse';\nexport const p = parse;",
  },
  {
    name: 'zustand',
    rule: 'tallylift/no-new-store',
    file: 'src/shared/probe/probeStore.ts',
    code: "export { create } from 'zustand';",
  },
  {
    name: 'localStorage',
    rule: 'tallylift/storage-in-stores',
    file: 'src/shared/probe/probe.ts',
    code: "export const read = () => localStorage.getItem('x');",
  },
  {
    name: 'flags store',
    rule: 'tallylift/flags-through-hooks',
    file: 'src/features/probe/useProbeState.ts',
    code: "import { useFlagsStore } from '../../shared/flags';\nexport const s = useFlagsStore;",
  },
  {
    name: 'forwardRef',
    rule: 'no-restricted-properties',
    message: 'forwardRef',
    file: TSX,
    code: component('return null;', 'export const F = React.forwardRef(() => null);'),
  },
  {
    name: 'long function',
    rule: 'max-lines-per-function',
    file: 'src/features/probe/probeLogic.ts',
    code: `export function long() {\n${'  void 0;\n'.repeat(85)}}\n`,
  },
];

const hits = (found: string[], rule: string, message = '') =>
  found.some(r => r.startsWith(`${rule}: `) && r.includes(message));

describe('each Code rule lint check reports code that breaks it', () => {
  it.each(PROBES)('$name: $rule', async ({ rule, message, file, code }) => {
    const found = await reports(file, code);
    expect(hits(found, rule, message), found.join('\n')).toBe(true);
  });

  it('lets the files each rule allows through', async () => {
    const stateHook = component(
      'void (async () => { try { await Promise.resolve(); } catch { return; } })();\nreturn null;',
    ).replace('Probe(', 'useProbeState(');
    const allowed = [
      ['src/features/probe/useProbeState.tsx', stateHook, 'tallylift/state-in-state-hooks'],
      ['src/shared/flags/useFlagsStore.ts', "export { create } from 'zustand';", 'tallylift/no-new-store'],
      ['src/Legacy.tsx', component('return <button type="button" />;'), 'react/forbid-elements'],
      [
        'src/features/probe/probeLogic.ts',
        'export const pairs = [[1]].map(r => r.map(c => c * 2));',
        'tallylift/no-nested-map',
      ],
    ] as const;
    for (const [file, code, rule] of allowed) {
      expect(hits(await reports(file, code), rule), `${rule} in ${file}`).toBe(false);
    }
  });
});
