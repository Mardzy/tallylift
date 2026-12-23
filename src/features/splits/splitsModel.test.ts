import { describe, expect, it } from 'vitest';
import { parseProgram, type ProgramSession } from '../../../lib/program';
import {
  applySessionOrder,
  exerciseCount,
  exerciseLine,
  moved,
  rotationChain,
  sameList,
  savedName,
} from './splitsModel';

const MD = `# Program: Mine

## Meta
- rotation: A → B

## Sessions
### A
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Cable Curl | 2 x 8 | | |
| Squat | 3 x 5 | | |

### B
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Row | 3 x 8 | | |

### C
`;
const sessions = parseProgram(MD).sessions;

describe('splitsModel', () => {
  it('counts the exercises of a session and lists their names', () => {
    expect(exerciseCount(sessions[0] as ProgramSession)).toBe(2);
    expect(exerciseCount(sessions[2] as ProgramSession)).toBe(0);
    expect(exerciseLine(sessions[0] as ProgramSession, { Squat: { name: 'Back squat' } } as never)).toBe(
      'Cable Curl · Back squat',
    );
  });

  it('writes the rotation as a chain', () => {
    expect(rotationChain(['A', 'B'])).toBe('A → B');
    expect(rotationChain([])).toBe('');
  });

  it('moves one item one place and stops at the ends', () => {
    expect(moved(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moved(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });

  it('compares lists', () => {
    expect(sameList(['a'], ['a'])).toBe(true);
    expect(sameList(['a'], ['b'])).toBe(false);
    expect(sameList(['a'], [])).toBe(false);
  });

  it('puts the sessions in the order given', () => {
    const out = parseProgram(applySessionOrder(MD, ['C', 'A', 'B']));
    expect(out.sessions.map(s => s.name)).toEqual(['C', 'A', 'B']);
    expect(out.sessions[1]?.sections[0]?.slots).toHaveLength(2);
  });

  it('leaves the order alone for a name it does not find', () => {
    const out = parseProgram(applySessionOrder(MD, ['Nope', 'A']));
    expect(out.sessions.map(s => s.name)).toEqual(['A', 'B', 'C']);
  });

  it('names a saved split by its title, else its file', () => {
    expect(savedName({ file: 'x.md', program: parseProgram(MD) })).toBe('Mine');
    expect(savedName({ file: 'x.md', program: { ...parseProgram(MD), title: '' } })).toBe('x.md');
  });
});
