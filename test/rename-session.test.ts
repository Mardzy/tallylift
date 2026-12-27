import { describe, expect, it } from 'vitest';
import { nextUp } from '../lib/active.ts';
import { renameLogSession } from '../lib/log-set.ts';
import { parseProgram, setSession } from '../lib/program.ts';
import { createFsStore } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';

const program = (rotation: string) => `# Split

## Meta
- rotation: ${rotation}

## Sessions

### Pull A
- Row: 3x8

### Push A
- Press: 3x8
`;

const rename = (md: string, from: string, to: string) => {
  const was = parseProgram(md).sessions.find(s => s.name === from)!;
  return setSession(md, from, { ...was, name: to });
};

describe('setSession rename', () => {
  it('renames every place the session holds in the rotation', () => {
    const out = rename(program('Pull A → Push A → Pull A'), 'Pull A', 'Pull B');
    expect(parseProgram(out).sessions.map(s => s.name)).toEqual(['Pull B', 'Push A']);
    expect(parseProgram(out).rotation).toEqual(['Pull B', 'Push A', 'Pull B']);
  });

  it('keeps text after the rotation chain', () => {
    const out = rename(program('Pull A → Push A (every 3 days)'), 'Pull A', 'Pull B');
    expect(parseProgram(out).rotation).toEqual(['Pull B', 'Push A']);
    expect(out).toContain('(every 3 days)');
  });

  it('leaves a rotation that does not name the session alone', () => {
    const md = program('Push A');
    expect(parseProgram(rename(md, 'Pull A', 'Pull B')).rotation).toEqual(['Push A']);
  });

  it('does not touch the rotation when the name stays', () => {
    const md = program('Pull A → Push A');
    const was = parseProgram(md).sessions[0]!;
    expect(parseProgram(setSession(md, 'Pull A', { ...was, description: 'x' })).rotation).toEqual(['Pull A', 'Push A']);
  });
});

describe('logged days after a rename (#915)', () => {
  const day = (session: string, eol = '\n') =>
    ['---', `session: ${session}`, 'status: done', '---', '', '## Actual', '- Row: 40x8', ''].join(eol);

  it('changes only the session line, in any case or quoting, keeping the line ending', () => {
    expect(renameLogSession(day('"pull a"', '\r\n'), 'Pull A', 'Pull B')).toBe(day('Pull B', '\r\n'));
    expect(renameLogSession(day('Pull AA'), 'Pull A', 'Pull B')).toBe(day('Pull AA'));
  });

  it('keeps Next up where it was', async () => {
    const fs = memoryFs({
      '.coach.json': '{"default_athlete":"sam"}',
      'athletes/sam/log/2026-12-01.md': day('Pull A'),
      'athletes/sam/log/2026-12-03.md': day('Push A'),
    });
    const store = createFsStore(fs, {});
    const md = program('Pull A → Push A → Legs') + '\n### Legs\n- Squat: 3x8\n';
    const renamed = rename(md, 'Push A', 'Press');
    await store.renameSessionInLogs('sam', 'Push A', 'Press');
    expect(nextUp(parseProgram(renamed), await store.readLogs('sam'))?.name).toBe('Legs');
  });
});
