import { describe, expect, it } from 'vitest';
import { programRules } from './program-rules.ts';

describe('programRules', () => {
  it('reads the bullets of the progression rules, with their lead-ins and nested lines', () => {
    const md = `# Program: X

## Progression rules
- **Warm-up:** 5 easy reps.
- Each set **progresses** on its own:
  - 10 reps: go up.
- **Units**: kg.

### Rep-range exercises
Prose is left out.
- Same weight.

## Deload rules
- Not shown.
`;
    expect(programRules(md)).toEqual([
      { title: 'Warm-up', text: '5 easy reps.' },
      { title: 'Each set progresses on its own: 10 reps: go up.', text: '' },
      { title: 'Units', text: 'kg.' },
      { title: 'Rep-range exercises', text: '' },
      { title: 'Same weight.', text: '' },
    ]);
  });

  it('has none without the section or without a program', () => {
    expect(programRules('# Program: X\n\n## Sessions\n')).toEqual([]);
    expect(programRules(null)).toEqual([]);
  });
});
