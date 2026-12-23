import { describe, expect, it } from 'vitest';
import { splitSummary } from './splitText';

const input = {
  name: 'Push Pull Legs',
  description: ' Three days. ',
  rotation: ['Push', 'Pull', 'Push'],
  sessions: [
    {
      name: 'Push',
      description: 'Chest first',
      exercises: [
        { exercise: 'Bench Press', sets: 3, reps: { min: 8, max: 12 }, load: 60 },
        { exercise: 'Dip', sets: 2, reps: { min: 10, max: 10 }, load: 0 },
      ],
    },
    { name: 'Pull', exercises: [{ exercise: 'Row', sets: 3, reps: { min: 6, max: 8 }, load: 50 }] },
  ],
};

describe('splitSummary', () => {
  it('lists each session with its exercises, sets × reps and load', () => {
    const s = splitSummary(input, 'metric');
    expect(s.name).toBe('Push Pull Legs');
    expect(s.sessions.map(x => x.name)).toEqual(['Push', 'Pull']);
    expect(s.sessions[0]!.exercises).toEqual(['Bench Press 3 × 8–12 at 60 kg', 'Dip 2 × 10 at bodyweight']);
  });

  it('joins the rotation with arrows, repeats kept', () => {
    expect(splitSummary(input, 'metric').rotation).toBe('Push → Pull → Push');
  });

  it('carries the descriptions and the session today becomes', () => {
    const s = splitSummary(input, 'metric');
    expect(s.description).toBe('Three days.');
    expect(s.sessions.map(x => x.description)).toEqual(['Chest first', '']);
    expect(s.first).toBe('Push');
  });

  it('uses the person’s weight unit', () => {
    expect(splitSummary(input, 'imperial').sessions[0]!.exercises[0]).toContain('60 lb');
  });

  it('survives an input with nothing usable', () => {
    expect(splitSummary(null, 'metric')).toEqual({ name: '', description: '', first: '', sessions: [], rotation: '' });
    expect(splitSummary({ sessions: [{ exercises: [{}] }] }, 'metric').sessions[0]!.exercises).toHaveLength(1);
  });
});
