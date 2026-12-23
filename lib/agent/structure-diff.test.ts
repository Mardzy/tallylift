import { describe, expect, it } from 'vitest';
import { parseProgram } from '../program.ts';
import { diffSession, rotationDetail, sessionDetail } from './structure-diff.ts';

const PROGRAM = parseProgram(`# Program: Split

## Meta
- rotation: Pull A → Push A

## Sessions

### Pull A

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Lat Pulldown | 3 x 6–10 | 10 | Set 3 after rest |
| Cable Curl | 2 x 8-10 | | |
| Pull-up | 3 x AMRAP | | |
| Face Pull | 5+ | | |

### Push A

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Chest Fly | 2 x 8–12 | | |
`);

const slot = (exercise: string, sets: number, min: number, max: number, extra = {}) => ({
  exercise,
  sets,
  reps: { min, max },
  ...extra,
});

describe('sessionDetail', () => {
  it('reads the session the call names, in any case, as the file has it', () => {
    const { before } = sessionDetail(PROGRAM, { session: 'pull a', name: 'Pull A' });
    expect(before?.name).toBe('Pull A');
    expect(before?.slots.map(s => [s.exercise, s.sets])).toEqual([
      ['Lat Pulldown', '3 x 6–10'],
      ['Cable Curl', '2 x 8-10'],
      ['Pull-up', '3 x AMRAP'],
      ['Face Pull', '5+'],
    ]);
    expect(before?.inRotation).toBe(true);
  });

  it('has nothing before for a new session or a name the file lacks', () => {
    expect(sessionDetail(PROGRAM, { name: 'Legs' }).before).toBeNull();
    expect(sessionDetail(PROGRAM, { session: 'Legs', name: 'Legs' }).before).toBeNull();
  });
});

describe('diffSession', () => {
  const diff = (input: object) => diffSession(sessionDetail(PROGRAM, input), input);

  it('shows a swapped exercise as one line out and one in; slots that stay are left out', () => {
    const d = diff({
      session: 'Pull A',
      name: 'Pull A',
      exercises: [
        slot('Lat Pulldown', 3, 6, 10, { rpe: '10', notes: 'Set 3 after rest' }),
        slot('Hammer Curl', 2, 8, 10),
        slot('Pull-up', 3, 1, 1),
        slot('Face Pull', 5, 5, 5),
      ],
    });
    expect(d.removed.map(s => s.exercise)).toEqual(['Cable Curl', 'Pull-up', 'Face Pull']);
    expect(d.inserted.map(s => [s.exercise, s.sets])).toEqual([
      ['Hammer Curl', '2 x 8–10'],
      ['Pull-up', '3 x 1'],
      ['Face Pull', '5 x 5'],
    ]);
    expect(d.reordered).toBe(false);
    expect(d.renamed).toBeNull();
  });

  it('keeps the file text for sets it says the same, in another dash', () => {
    const d = diff({ session: 'Pull A', name: 'Pull A', exercises: [slot('Cable Curl', 2, 8, 10)] });
    expect(d.removed.map(s => s.exercise)).toEqual(['Lat Pulldown', 'Pull-up', 'Face Pull']);
    expect(d.inserted).toEqual([]);
  });

  it('shows sets text it cannot express as the file has it, and says it rewrites it', () => {
    const d = diff({
      session: 'Pull A',
      name: 'Pull A',
      exercises: [slot('Lat Pulldown', 3, 6, 10, { rpe: '10', notes: 'Set 3 after rest' }), slot('Pull-up', 3, 8, 8)],
    });
    expect(d.removed.map(s => s.sets)).toEqual(['2 x 8-10', '3 x AMRAP', '5+']);
    expect(d.rewritesSets).toBe(true);
  });

  it('takes out RPE and notes the call does not repeat', () => {
    const d = diff({ session: 'Pull A', name: 'Pull A', exercises: [slot('Lat Pulldown', 3, 6, 10)] });
    expect(d.removed[0]).toMatchObject({ exercise: 'Lat Pulldown', rpe: '10', notes: 'Set 3 after rest' });
    expect(d.inserted[0]).toMatchObject({ exercise: 'Lat Pulldown', rpe: '', notes: '' });
  });

  it('notices a new order', () => {
    const d = diff({
      session: 'Push A',
      name: 'Push A',
      exercises: [slot('Chest Fly', 2, 8, 12)],
    });
    expect(d.reordered).toBe(false);
    const swapped = diff({
      session: 'Pull A',
      name: 'Pull A',
      exercises: [
        slot('Cable Curl', 2, 8, 10),
        slot('Lat Pulldown', 3, 6, 10, { rpe: '10', notes: 'Set 3 after rest' }),
        slot('Pull-up', 3, 8, 8),
      ],
    });
    expect(swapped.reordered).toBe(true);
  });

  it('shows a rename and a description change, and says the rotation still has the old name', () => {
    const d = diff({ session: 'Pull A', name: 'Pull B', description: 'Back day' });
    expect(d.renamed).toEqual({ from: 'Pull A', to: 'Pull B' });
    expect(d.description).toEqual({ from: '', to: 'Back day' });
    expect(d.staleRotation).toBe(true);
    expect(d.removed).toEqual([]);
    expect(d.inserted).toEqual([]);
  });

  it('shows every exercise of a new session as added', () => {
    const d = diff({ name: 'Legs', exercises: [slot('Squat', 3, 5, 5)] });
    expect(d.added).toBe(true);
    expect(d.inserted.map(s => [s.exercise, s.sets])).toEqual([['Squat', '3 x 5']]);
    expect(d.removed).toEqual([]);
  });
});

describe('exercise names the command resolves', () => {
  it('shows an alias as the name the file uses, so a slot Apply keeps is not shown as out and in', () => {
    const input = { session: 'Pull A', name: 'Pull A', exercises: [slot('curl', 2, 8, 10)] };
    const detail = sessionDetail(PROGRAM, input, { curl: 'Cable Curl' });
    const d = diffSession(detail, input);
    expect(d.removed.map(s => s.exercise)).toEqual(['Lat Pulldown', 'Pull-up', 'Face Pull']);
    expect(d.inserted).toEqual([]);
    expect(d.unknownExercises).toEqual([]);
  });

  it('lists an exercise the command cannot resolve', () => {
    const input = { session: 'Pull A', name: 'Pull A', exercises: [slot('Zercher Curl', 2, 8, 10)] };
    expect(diffSession(sessionDetail(PROGRAM, input, {}), input).unknownExercises).toEqual(['Zercher Curl']);
  });

  it('lists an exercise that matches more than one as ambiguous, not as unknown', () => {
    const input = { session: 'Pull A', name: 'Pull A', exercises: [slot('Curl', 2, 8, 10)] };
    const d = diffSession(sessionDetail(PROGRAM, input, {}, ['curl']), input);
    expect(d.ambiguousExercises).toEqual(['Curl']);
    expect(d.unknownExercises).toEqual([]);
  });
});

describe('a name that would fail on Apply', () => {
  it('flags a session name another session has, but not the session own name', () => {
    expect(sessionDetail(PROGRAM, { session: 'Pull A', name: 'push a' }).nameTaken).toBe(true);
    expect(sessionDetail(PROGRAM, { name: 'Push A' }).nameTaken).toBe(true);
    expect(sessionDetail(PROGRAM, { session: 'Pull A', name: 'pull a' }).nameTaken).toBe(false);
  });

  it('lists rotation names the split lacks', () => {
    expect(rotationDetail(PROGRAM, {}, { sessions: ['Pull A', 'Legs'] }).unknown).toEqual(['Legs']);
    expect(rotationDetail(PROGRAM, {}, { sessions: ['push a'] }).unknown).toEqual([]);
  });
});

describe('rotationDetail', () => {
  it('reads the rotation before and after, with the name as the file spells it', () => {
    const d = rotationDetail(PROGRAM, {}, { sessions: ['push a', 'Pull A'] });
    expect(d.before).toEqual(['Pull A', 'Push A']);
    expect(d.after).toEqual(['Push A', 'Pull A']);
  });

  it('says which session is next up before and after', () => {
    const d = rotationDetail(PROGRAM, {}, { sessions: ['Push A', 'Pull A'] });
    expect(d.nextBefore).toBe('Pull A');
    expect(d.nextAfter).toBe('Push A');
  });

  it('keeps a name the split lacks as typed', () => {
    expect(rotationDetail(PROGRAM, {}, { sessions: ['Legs'] }).after).toEqual(['Legs']);
  });
});
