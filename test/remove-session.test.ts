import { describe, expect, it } from 'vitest';
import { parseProgram, removeSession } from '../lib/program.ts';

const program = (rotation: string) => `# Split

## Meta
- rotation: ${rotation}

## Sessions

### Pull A
- Row: 3x8

### Push A
- Press: 3x8
`;

describe('removeSession', () => {
  it('removes every place the session holds in the rotation', () => {
    const out = removeSession(program('Pull A → Push A → Pull A'), 'Pull A');
    expect(parseProgram(out).sessions.map(s => s.name)).toEqual(['Push A']);
    expect(parseProgram(out).rotation).toEqual(['Push A']);
  });

  it('leaves an empty rotation when the last entry goes', () => {
    const out = removeSession(program('Pull A').replace(/### Push A[\s\S]*/, ''), 'Pull A');
    expect(parseProgram(out).sessions).toEqual([]);
    expect(parseProgram(out).rotation).toEqual([]);
  });

  it('keeps the text after the chain', () => {
    const out = removeSession(program('Pull A → Push A (repeat weekly)'), 'Pull A');
    expect(out).toContain('- rotation: Push A (repeat weekly)');
  });

  it('leaves the rotation line alone when the session is not in it', () => {
    const md = program('Push A');
    expect(removeSession(md, 'Pull A')).toContain('- rotation: Push A\n');
  });
});
