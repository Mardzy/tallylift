import { describe, expect, it } from 'vitest';
import { resultText } from './voiceText';

describe('resultText', () => {
  it('says bodyweight loads in words', () => {
    expect(resultText({ code: 'unusual', load: 'BW+10', reps: 200 }, 'metric')).toBe(
      'bodyweight plus 10 for 200. Did you mean that? Say yes or no.',
    );
  });

  it('says what was wrong with a number', () => {
    expect(resultText({ code: 'wrong-unit' }, 'metric')).toBe('Your weights are in kilos.');
    expect(resultText({ code: 'zero-reps' }, 'metric')).toBe('Reps start at 1. Nothing saved.');
  });

  it('says last time, or that there is none', () => {
    expect(resultText({ code: 'last', sets: ['80 × 8', '80 × 7'] }, 'metric')).toBe(
      'Last time: 80 kilos for 8, 80 kilos for 7.',
    );
    expect(resultText({ code: 'last', sets: [] }, 'metric')).toBe('No earlier sets for this exercise.');
  });
});
