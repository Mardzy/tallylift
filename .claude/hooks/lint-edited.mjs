#!/usr/bin/env node
// Claude Code PostToolUse hook: lints each file an agent edits and hands the problems back to the agent, so the Code
// rules in AGENTS.md are enforced while the code is written, not only in CI. Exit code 2 shows stderr to the agent.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const file = input.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!file || !/\.(ts|tsx|js|mjs|cjs)$/.test(file) || !existsSync(file)) {
  process.exit(0);
}
const rel = relative(root, resolve(file));
if (rel.startsWith('..') || rel.startsWith('node_modules')) {
  process.exit(0);
}

const run = spawnSync('pnpm', ['exec', 'eslint', '--no-warn-ignored', rel], { cwd: root, encoding: 'utf8' });
if (run.status === 0) {
  process.exit(0);
}
process.stderr.write(
  `ESLint found problems in ${rel}. Fix them before going on (Code rules: AGENTS.md, docs/conventions.md).\n` +
    `${run.stdout}${run.stderr}`,
);
process.exit(2);
