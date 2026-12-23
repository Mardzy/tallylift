// Safety rail for the agent loop (#68): a PR labelled `agent` must not change the files that decide what CI checks,
// what agents may do, or how the app is signed and released. Humans change those. See docs/factory.md.
//
// `.github/workflows/agent-guard.yml` runs this on every PR, always main's copy, so a PR can't edit the script to let
// itself through. It fails an agent PR that touches a protected file; for any other PR it
// lists them and passes (`--warn`), because a human changes those on purpose.
// Locally: `git diff --name-only origin/main... | node scripts/agent-guard.ts [--warn]`.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export type Rule = { pattern: RegExp; reason: string };
export type Blocked = { file: string; reason: string };

export const PROTECTED: Rule[] = [
  { pattern: /^\.github\/workflows\//, reason: 'CI and release workflows' },
  { pattern: /^\.github\/actions\//, reason: 'the setup step every CI job uses' },
  { pattern: /^\.github\/CODEOWNERS$/, reason: 'code owners' },
  {
    pattern:
      /^scripts\/(?:(?:agent-guard|auto-revert|ci-affected|factory-metrics|pr-files|scope-check|screenshot-sizes)\.ts|adopt-baselines\.sh)$/,
    reason: 'decides which checks run, what agents may change, or how they are measured',
  },
  { pattern: /^src-tauri\/tauri(?:\.[\w-]+)?\.conf\.json$/, reason: 'app identity, bundling and signing config' },
  { pattern: /^src-tauri\/capabilities\//, reason: 'native permissions' },
  { pattern: /^src-tauri\/gen\/android\/.*\.gradle(?:\.kts)?$/, reason: 'Android build and signing config' },
  { pattern: /(?:^|\/)(?:keystore\.properties|[^/]+\.(?:keystore|jks|p12|pfx|pem|key))$/i, reason: 'signing keys' },
  { pattern: /^src-tauri\/gen\/android\/.*AndroidManifest\.xml$/, reason: 'native Android permissions' },
  { pattern: /^(?:eslint\.config\.js$|eslint-rules\/)/, reason: 'lint rules that enforce the Code rules' },
  {
    pattern: /^(?:package\.json|\.pnpmfile\.cjs|pnpm-workspace\.yaml|\.npmrc|\.nvmrc|tsconfig(?:\.[\w-]+)?\.json)$/,
    reason: 'scripts, dependencies, install, Node and compiler settings CI runs with',
  },
  { pattern: /^(?:vite|vitest|playwright|prettier)\.config\.[cm]?[jt]s$/, reason: 'build, test and format config' },
  { pattern: /^\.mcp\.json$/, reason: 'the tools agents can reach' },
  {
    pattern: /^(?:AGENTS\.md|CLAUDE\.md|CONTRIBUTING\.md|docs\/conventions\.md|docs\/factory\.md)$/,
    reason: 'the rules authors and reviewers follow',
  },
  {
    pattern: /^\.claude\/(?:settings(?:\.local)?\.json$|hooks\/|loop\/|skills\/|agents\/|commands\/)/,
    reason: "the agents' own rules, hooks, skills, subagents and commands",
  },
];

/** Files an agent PR may not change, each with the reason. Empty when the PR is allowed. */
export function blockedFiles(files: string[], rules: Rule[] = PROTECTED): Blocked[] {
  return files.flatMap(file => {
    const rule = rules.find(r => r.pattern.test(file));
    return rule ? [{ file, reason: rule.reason }] : [];
  });
}

/** `warn`: not an agent PR, so list the files without failing. */
export function report(blocked: Blocked[], warn = false): string {
  if (blocked.length === 0) return 'agent-guard: no protected files changed.';
  const files = blocked.map(b => `- ${b.file}: ${b.reason}`);
  if (warn) {
    return [
      'agent-guard: not an `agent` PR, so this passes. It changes protected files, which a human must have meant to change (docs/factory.md):',
      '',
      ...files,
    ].join('\n');
  }
  return [
    'agent-guard: this agent PR changes files only a human may change (docs/factory.md):',
    '',
    ...files,
    '',
    "Move these changes to a human PR, or drop them; removing the `agent` label doesn't lift the check.",
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = readFileSync(0, 'utf8')
    .split('\n')
    .map(f => f.trim())
    .filter(Boolean);
  const warn = process.argv.includes('--warn');
  const blocked = blockedFiles(files);
  console.log(report(blocked, warn));
  process.exitCode = blocked.length > 0 && !warn ? 1 : 0;
}
