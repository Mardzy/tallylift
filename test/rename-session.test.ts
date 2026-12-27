import { describe, expect, it } from 'vitest';
import { nextUp } from '../lib/active.ts';
import { parseProgram, setSession } from '../lib/program.ts';
import { day } from './plan-helpers.ts';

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

describe('Next up after a rename (#915)', () => {
  const logs = { '2026-12-01': day('Pull A', 1), '2026-12-03': day('Push A', 1) };
  const md = program('Pull A → Push A → Legs').replace('### Push A', '### Legs\n- Squat: 3x8\n\n### Push A');

  it('days logged under the old name still count', () => {
    const once = rename(md, 'Push A', 'Push, heavy');
    expect(nextUp(parseProgram(once), logs)?.name).toBe('Legs');
    const twice = rename(once, 'Push, heavy', 'Press');
    expect(parseProgram(twice).renamed).toEqual([
      ['Push A', 'Press'],
      ['Push, heavy', 'Press'],
    ]);
    expect(nextUp(parseProgram(twice), logs)?.name).toBe('Legs');
  });

  it('renaming back leaves nothing to translate from the current name', () => {
    const back = rename(rename(md, 'Push A', 'Press'), 'Press', 'Push A');
    expect(parseProgram(back).renamed).toEqual([['Press', 'Push A']]);
    expect(nextUp(parseProgram(back), logs)?.name).toBe('Legs');
  });
});
