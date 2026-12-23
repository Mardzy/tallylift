import { describe, expect, it } from 'vitest';
import { activityOf, activityProblems, EMPTY_FORM } from './activity';

const form = (over = {}) => ({ ...EMPTY_FORM, name: 'Spin', minutes: '45', ...over });

describe('activityProblems', () => {
  it('accepts a name and minutes, with calories and a note optional', () => {
    expect(activityProblems(form())).toEqual([]);
    expect(activityProblems(form({ calories: '520', note: 'hard' }))).toEqual([]);
  });
  it('names every field that is wrong, in the order shown', () => {
    expect(activityProblems(EMPTY_FORM)).toEqual(['name', 'minutes']);
    expect(activityProblems(form({ name: ' ', minutes: '0', calories: '0' }))).toEqual(['name', 'minutes', 'calories']);
  });
  it('refuses a name the coach would read differently, and numbers too big to be exact', () => {
    expect(activityProblems(form({ name: 'Run 5min — hi' }))).toEqual(['nameRead']);
    expect(activityProblems(form({ name: 'Zone 2 run' }))).toEqual([]);
    expect(activityProblems(form({ minutes: '99999999999999999999' }))).toEqual(['minutes']);
    expect(activityProblems(form({ calories: '99999999999999999999' }))).toEqual(['calories']);
  });
  it('wants whole numbers: no decimals, signs or words', () => {
    for (const bad of ['4.5', '-5', '45min', '1e3', ''])
      expect(activityProblems(form({ minutes: bad }))).toEqual(['minutes']);
    expect(activityProblems(form({ calories: '5.5' }))).toEqual(['calories']);
  });
});

describe('activityOf', () => {
  it('turns the typed text into an activity, calories null when left empty', () => {
    expect(activityOf(form({ name: ' Spin ', note: ' hard ' }))).toEqual({
      name: 'Spin',
      minutes: 45,
      calories: null,
      note: 'hard',
    });
    expect(activityOf(form({ calories: '520' })).calories).toBe(520);
  });
  it('flattens line breaks in the note to spaces', () => {
    expect(activityOf(form({ note: 'a\nb\r\n\nc' })).note).toBe('a b c');
  });
});
