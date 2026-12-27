import { describe, expect, it } from 'vitest';
import { nextUp } from '../lib/active.ts';
import { earlyPlanDate } from '../lib/plans.ts';
import { parseProgram, removeSession, setSession } from '../lib/program.ts';
import type { Logs } from '../lib/types.ts';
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
  const renameOn = (text: string, from: string, to: string, on = '2026-12-05') => {
    const was = parseProgram(text).sessions.find(s => s.name === from)!;
    return setSession(text, from, { ...was, name: to }, on);
  };
  const next = (text: string, history: Logs = logs) => nextUp(parseProgram(text), history)?.name;
  const add = (text: string, name: string) =>
    setSession(text, null, { name, description: '', sections: [], extra: '' });

  it('counts days logged under the old name, through a chain of renames', () => {
    const once = renameOn(md, 'Push A', 'Push, (heavy)');
    expect(next(once)).toBe('Legs');
    expect(next(renameOn(once, 'Push, (heavy)', 'Press'))).toBe('Legs');
    expect(next(renameOn(renameOn(md, 'Push A', 'Press'), 'Press', 'Push A'))).toBe('Legs');
  });

  it('keeps the old days when a new session takes the old name', () => {
    const reused = add(renameOn(md, 'Push A', 'Press'), 'Push A');
    expect(next(reused)).toBe('Legs');
    expect(next(renameOn(reused, 'Push A', 'Spare'))).toBe('Legs');
  });

  it('keeps them when another session is renamed to the old name, or two swap', () => {
    expect(next(renameOn(renameOn(md, 'Pull A', 'Pull'), 'Legs', 'Pull A'))).toBe('Pull A');
    const swapped = renameOn(renameOn(renameOn(md, 'Pull A', 'Tmp'), 'Push A', 'Pull A'), 'Tmp', 'Push A');
    expect(next(swapped)).toBe('Legs');
  });

  it('forgets renames that led to a deleted session', () => {
    const gone = removeSession(renameOn(md, 'Push A', 'Press'), 'Press');
    expect(parseProgram(gone).renamed).toBeUndefined();
  });

  it('brings a plan dated under the old name forward', () => {
    const planned = { '2026-12-20': day('Push A', 0) };
    const renamed = parseProgram(renameOn(md, 'Push A', 'Press'));
    expect(earlyPlanDate(planned, 'Press', '2026-12-10', renamed)).toBe('2026-12-20');
  });
});
