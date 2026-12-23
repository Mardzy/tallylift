// docs/agent.md lists every tool with its tier. This keeps the table and the registry in step.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AGENT_TOOLS } from './registry.ts';

const doc = readFileSync(resolve(import.meta.dirname, '..', '..', '..', 'docs', 'agent.md'), 'utf8');
const rows = [...doc.matchAll(/^\| `(\w+)` \| (read|apply|confirm) \|/gm)].map(m => [m[1], m[2]] as const);

describe('docs/agent.md tools table', () => {
  it.each(AGENT_TOOLS.map(t => [t.definition.name, t.tier] as const))('lists %s with tier %s', (name, tier) => {
    expect(rows).toContainEqual([name, tier]);
  });

  it('lists no tool the registry lacks, and none twice', () => {
    const names = rows.map(([name]) => name);
    expect(names.sort()).toEqual(AGENT_TOOLS.map(t => t.definition.name).sort());
  });
});
