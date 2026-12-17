// Code rules from AGENTS.md that ESLint can't check file by file (cleanup epic #41).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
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
  if (typeof value === 'string' || typeof value === 'function') {
    return [];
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

  it('checks itself: catches a cross-feature import and a bad strings value', () => {
    expect(featureOf('src/features/train/x.ts')).toBe('train');
    expect(featureOf('src/shared/x.ts')).toBeUndefined();
    expect(badLeaves({ a: 'x', b: () => 'y', c: { d: 3 } }, 'strings')).toEqual(['strings.c.d']);
  });
});
