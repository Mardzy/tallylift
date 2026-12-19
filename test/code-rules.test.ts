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

async function rulesHit(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(m => m.ruleId ?? m.message);
}

const component = (body: string, head = '') =>
  `import * as React from 'react';\n${head}\nexport function Probe({ className }: { className?: string }) {\n${body}\n}\n`;

const PROBES: { rule: string; file: string; code: string }[] = [
  {
    rule: 'react/forbid-dom-props',
    file: 'src/features/probe/Probe.tsx',
    code: component('return <div style={{}} />;'),
  },
  {
    rule: 'no-restricted-syntax',
    file: 'src/features/probe/useProbeStyles.styles.ts',
    code: "export const styles = { root: { color: '#ffffff' } };",
  },
  { rule: 'react/jsx-no-literals', file: 'src/features/probe/Probe.tsx', code: component('return <div>Hello</div>;') },
  {
    rule: 'react/forbid-elements',
    file: 'src/features/probe/Probe.tsx',
    code: component('return <button type="button" />;'),
  },
  {
    rule: 'tallylift/class-name-last',
    file: 'src/features/probe/Probe.tsx',
    code: component(
      "return <div className={mergeClasses(className, 'x')} />;",
      "import { mergeClasses } from '@fluentui/react-components';",
    ),
  },
  {
    rule: 'tallylift/state-in-state-hooks',
    file: 'src/features/probe/Probe.tsx',
    code: component('void (async () => { await Promise.resolve(); })();\nreturn null;'),
  },
  {
    rule: 'tallylift/state-in-state-hooks',
    file: 'src/features/probe/probeLogic.ts',
    code: "import { openStore } from '../../../lib/store';\nexport const x = openStore;",
  },
  {
    rule: 'no-restricted-properties',
    file: 'src/features/probe/probeContext.ts',
    code: "import * as React from 'react';\nexport const c = React.createContext(undefined);",
  },
  {
    rule: 'react/no-multi-comp',
    file: 'src/features/probe/Probe.tsx',
    code: component('return null;') + 'export function Other() {\n  return null;\n}\n',
  },
  {
    rule: 'tallylift/no-nested-map',
    file: 'src/features/probe/Probe.tsx',
    code: component('return <ul>{[[1]].map(r => <li key={1}>{r.map(c => <b key={c}>{c}</b>)}</li>)}</ul>;'),
  },
  {
    rule: 'max-lines',
    file: 'src/features/probe/Probe.tsx',
    code: component(`${'const a = 1;\n'.repeat(160)}return null;`),
  },
  {
    rule: 'no-restricted-imports',
    file: 'src/features/probe/Probe.tsx',
    code: "import { routes } from '../../app/routes';\nexport const r = routes;",
  },
  {
    rule: 'no-restricted-imports',
    file: 'src/ui/Probe/Probe.tsx',
    code: "import { strings } from '../../features/probe/strings';\nexport const s = strings;",
  },
  { rule: 'tallylift/no-new-store', file: 'src/shared/probe/probeStore.ts', code: "export { create } from 'zustand';" },
  {
    rule: 'tallylift/storage-in-stores',
    file: 'src/shared/probe/probe.ts',
    code: "export const read = () => localStorage.getItem('x');",
  },
  {
    rule: 'tallylift/flags-through-hooks',
    file: 'src/features/probe/useProbeState.ts',
    code: "import { useFlagsStore } from '../../shared/flags';\nexport const s = useFlagsStore;",
  },
  {
    rule: 'no-restricted-properties',
    file: 'src/features/probe/Probe.tsx',
    code: component('return null;', 'export const F = React.forwardRef(() => null);'),
  },
  {
    rule: 'max-lines-per-function',
    file: 'src/features/probe/probeLogic.ts',
    code: `export function long() {\n${'  void 0;\n'.repeat(85)}}\n`,
  },
];

describe('each Code rule lint check reports code that breaks it', () => {
  it.each(PROBES)('$rule in $file', async ({ rule, file, code }) => {
    expect(await rulesHit(file, code)).toContain(rule);
  });

  it('lets the files each rule allows through', async () => {
    const stateHook = component(
      'void (async () => { try { await Promise.resolve(); } catch { return; } })();\nreturn null;',
    ).replace('Probe(', 'useProbeState(');
    expect(await rulesHit('src/features/probe/useProbeState.tsx', stateHook)).not.toContain(
      'tallylift/state-in-state-hooks',
    );
    expect(await rulesHit('src/shared/flags/useFlagsStore.ts', "export { create } from 'zustand';")).not.toContain(
      'tallylift/no-new-store',
    );
    expect(await rulesHit('src/Legacy.tsx', component('return <button type="button" />;'))).not.toContain(
      'react/forbid-elements',
    );
  });
});
