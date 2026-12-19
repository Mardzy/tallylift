import { describe, expect, it } from 'vitest';
import { checkScope, closedIssues, inScope, report, scopeOf } from '../scripts/scope-check.ts';

const ISSUE = [
  '## Why',
  'Mentions `src/elsewhere.ts` outside the Scope.',
  '',
  '## Scope',
  '',
  '`eslint.config.js`, `eslint-rules/`, `test/code-rules.test.ts`, `src/features/*/strings.ts` (a note), `scripts/`.',
  '',
  '## Acceptance criteria',
  '- [ ] `docs/other.md` is not scope',
].join('\r\n');

describe('scope check', () => {
  it('finds the issues a PR body closes', () => {
    expect(closedIssues('Closes #66\nfixes: #12, resolves #66 and see #9')).toEqual([66, 12]);
    expect(closedIssues('Part of #59')).toEqual([]);
    expect(closedIssues('Closes:#3 and closes Mardzy/tallylift#4')).toEqual([3, 4]);
  });

  it("reads only the Scope section's paths", () => {
    expect(scopeOf(ISSUE)).toEqual([
      'eslint.config.js',
      'eslint-rules/',
      'test/code-rules.test.ts',
      'src/features/*/strings.ts',
      'scripts/',
    ]);
    expect(scopeOf('## Why\nno scope here')).toBeNull();
    expect(scopeOf('## Scope\n`lib/`')).toEqual(['lib/']);
  });

  it('matches folders, files, one-segment globs, tests next to a file, and screenshots', () => {
    const scope = scopeOf(ISSUE) ?? [];
    expect(inScope('eslint-rules/tallylift.js', scope)).toBe(true);
    expect(inScope('scripts/scope-check.ts', scope)).toBe(true);
    expect(inScope('src/features/train/strings.ts', scope)).toBe(true);
    expect(inScope('src/features/train/deep/strings.ts', scope)).toBe(false);
    expect(inScope('src/features/train/strings.test.ts', scope)).toBe(true);
    expect(inScope('docs/screenshots/x/after.png', scope)).toBe(true);
    expect(inScope('eslint.config.json', scope)).toBe(false);
    expect(inScope('src/elsewhere.ts', scope)).toBe(false);
  });

  it('lists files outside the union of the closed issues’ scopes, and passes with nothing to check', () => {
    const bodies = new Map([
      [66, ISSUE],
      [7, '## Scope\n`docs/`'],
    ]);
    const files = ['eslint.config.js', 'docs/conventions.md', 'src/App.tsx'];
    expect(checkScope(files, [66, 7], bodies)).toMatchObject({ kind: 'checked', outside: ['src/App.tsx'] });
    expect(checkScope(files, [], bodies)).toEqual({ kind: 'no-issue' });
    expect(checkScope(files, [8], new Map([[8, 'no sections']]))).toEqual({ kind: 'no-scope', issues: [8] });
  });

  it('reports a warning or an error, naming the files', () => {
    const result = checkScope(['src/App.tsx'], [7], new Map([[7, '## Scope\n`docs/`']]));
    expect(report(result, false)).toContain('a warning for now');
    expect(report(result, false)).toContain('- src/App.tsx');
    expect(report(result, true)).not.toContain('warning');
  });
});
