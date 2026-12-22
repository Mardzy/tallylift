import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every component exported from src/ui/index.ts needs a story with autodocs, so the rule
// "a new or changed component needs a story" fails in CI instead of relying on review.
const UI_DIR = 'src/ui';

// Exports that draw nothing, so there is nothing to show in Storybook.
const NON_VISUAL: Record<string, string> = {
  tokens: 'Design constants (sizes, breakpoints, colours), not a component.',
  noAnimation: 'A test helper that stubs Element.animate, not a component.',
};

function exportedModules(): string[] {
  const index = readFileSync(`${UI_DIR}/index.ts`, 'utf8');
  return [...index.matchAll(/export \* from '\.\/([^']+)';/g)].map(m => m[1] ?? '');
}

/** One message per module that lacks a story or its autodocs tag; empty when all is covered. */
function missingStories(modules: string[]): string[] {
  const problems: string[] = [];
  for (const name of modules) {
    if (name in NON_VISUAL) continue;
    const path = `${UI_DIR}/${name}/${name}.stories.tsx`;
    if (!existsSync(path)) {
      problems.push(`${name}: no ${path}`);
    } else if (!/tags:\s*\[[^\]]*['"]autodocs['"][^\]]*\]/.test(readFileSync(path, 'utf8'))) {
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

  it('keeps the allow-list to names that are not components', () => {
    for (const name of Object.keys(NON_VISUAL)) {
      expect(existsSync(`${UI_DIR}/${name}/${name}.stories.tsx`), name).toBe(false);
    }
  });
});
