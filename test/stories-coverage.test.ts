import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every component exported from src/ui/index.ts needs a story with autodocs, so the rule
// "a new or changed component needs a story" fails in CI instead of relying on review.
const UI_DIR = 'src/ui';

// Exports that draw nothing, so there is nothing to show in Storybook.
const NON_VISUAL: Record<string, string> = {
  tokens: 'Design constants (sizes, breakpoints, colours), not a component.',
};

const EXPORT_ALL = /^export \* from '\.\/([^']+)';$/;

function indexLines(): string[] {
  return readFileSync(`${UI_DIR}/index.ts`, 'utf8')
    .split('\n')
    .filter(line => line.trim() !== '');
}

/** The modules the index re-exports. Any other line fails, so a new export style can't skip the check. */
function exportedModules(lines: string[] = indexLines()): string[] {
  return lines.map(line => {
    const name = EXPORT_ALL.exec(line)?.[1];
    if (!name) throw new Error(`src/ui/index.ts: unrecognised line "${line}"; use export * from './<Name>';`);
    return name;
  });
}

/** One message per module that lacks a story or its autodocs tag; empty when all is covered. */
function missingStories(modules: string[]): string[] {
  const problems: string[] = [];
  for (const name of modules) {
    if (name in NON_VISUAL) continue;
    const path = `${UI_DIR}/${name}/${name}.stories.tsx`;
    if (!existsSync(path)) {
      problems.push(`${name}: no ${path}`);
    } else if (!/^\s*tags:\s*\[[^\]]*['"]autodocs['"][^\]]*\]/m.test(readFileSync(path, 'utf8'))) {
      problems.push(`${name}: ${path} lacks tags: ['autodocs']`);
    }
  }
  return problems;
}

describe('stories coverage', () => {
  it('finds the exports of src/ui/index.ts', () => {
    expect(exportedModules()).toContain('Button');
  });

  it('gives every src/ui component a story with autodocs', () => {
    expect(missingStories(exportedModules())).toEqual([]);
  });

  it('names a component that has no story', () => {
    expect(missingStories(['NoSuchComponent'])).toEqual([
      'NoSuchComponent: no src/ui/NoSuchComponent/NoSuchComponent.stories.tsx',
    ]);
  });

  it('rejects an export line it does not recognise', () => {
    expect(() => exportedModules(["export { Foo } from './Foo';"])).toThrow('unrecognised line');
  });

  it('keeps the allow-list to real exports that are not components', () => {
    const exported = exportedModules();
    for (const name of Object.keys(NON_VISUAL)) {
      expect(exported, name).toContain(name);
      expect(existsSync(`${UI_DIR}/${name}/${name}.stories.tsx`), name).toBe(false);
    }
  });
});
