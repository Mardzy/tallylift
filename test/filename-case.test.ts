import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const withoutExtension = (path: string) => path.replace(/\.[^./]+$/, '');

/**
 * Groups of tracked paths that differ only by letter case, also when the extension differs: an import without an
 * extension (`./MeasurementForm`) resolves to the wrong file on a case-insensitive disk. Empty when none clash.
 */
export function caseClashes(paths: string[]): string[][] {
  const byLower = new Map<string, string[]>();
  for (const path of paths) {
    const key = withoutExtension(path).toLowerCase();
    byLower.set(key, [...(byLower.get(key) ?? []), path]);
  }
  return [...byLower.values()].filter(group => new Set(group.map(withoutExtension)).size > 1);
}

describe('tracked file names', () => {
  it('finds paths that differ only by case', () => {
    expect(caseClashes(['a/Foo.ts', 'a/foo.ts', 'a/bar.ts'])).toEqual([['a/Foo.ts', 'a/foo.ts']]);
    expect(caseClashes(['a/Foo.ts', 'b/foo.ts'])).toEqual([]);
    expect(caseClashes(['a/Foo.tsx', 'a/foo.ts'])).toEqual([['a/Foo.tsx', 'a/foo.ts']]);
    expect(caseClashes(['a/foo.ts', 'a/foo.css'])).toEqual([]);
  });

  // macOS and Windows file systems ignore case, so two such files overwrite each other on checkout
  // and imports resolve to the wrong one. (safe.directory: CI runs in a container owned by another user.)
  it('has no two tracked files that differ only by case', () => {
    const tracked = execFileSync('git', ['-c', 'safe.directory=*', 'ls-files', '-z'], { encoding: 'utf8' })
      .split('\0')
      .filter(Boolean);
    expect(caseClashes(tracked)).toEqual([]);
  });
});
