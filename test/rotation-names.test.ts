import { describe, expect, it } from 'vitest';
import { NEW_PROGRAM, parseProgram, setRotation } from '../lib/program.ts';

const NAMES = [
  'Push, heavy',
  'Legs (A)',
  'Arms; core',
  'Pull 2.0',
  'Day A → B',
  'Back\\slash',
  'Ends\\',
  'x\\,y',
  'Plain',
];

describe('rotation names with separator characters', () => {
  it.each(NAMES)('round-trips %s', name => {
    const md = setRotation(NEW_PROGRAM, [name, 'Other', name]);
    expect(parseProgram(md).rotation).toEqual([name, 'Other', name]);
  });

  it('round-trips all of them together and keeps the text after the chain', () => {
    const start = '# Program: S\n\n## Meta\n- rotation: A → B, every other day (note)\n\n## Sessions\n';
    const md = setRotation(start, NAMES);
    expect(parseProgram(md).rotation).toEqual(NAMES);
    expect(md).toContain(', every other day (note)');
    expect(parseProgram(setRotation(md, ['A', 'B'])).rotation).toEqual(['A', 'B']);
  });

  it('writes a plain name exactly as before', () => {
    expect(setRotation(NEW_PROGRAM, ['Push A', 'Pull A'])).toContain('- rotation: Push A → Pull A');
  });

  it('reads an escaped arrow as part of the name, not as the separator', () => {
    const md = '# Program: S\n\n## Meta\n- rotation: A\\\\ → B \\→ C\n';
    expect(parseProgram(md).rotation).toEqual(['A\\', 'B → C']);
  });

  it('still reads the coach plugin format, text after the chain included', () => {
    const md = '# Program: S\n\n## Meta\n- rotation: Push A → Pull A → Legs, more text\n';
    expect(parseProgram(md).rotation).toEqual(['Push A', 'Pull A', 'Legs']);
  });
});
