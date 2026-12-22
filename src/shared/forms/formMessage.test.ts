import { describe, expect, it } from 'vitest';
import { formMessage } from './formMessage';
import { formMessages } from './strings';

describe('formMessage', () => {
  it('looks up text for a key', () => {
    expect(formMessage('form.required')).toBe('Required');
  });

  it('puts the params into text that has values', () => {
    expect(formMessage('form.weight.tooHigh', { min: 45, max: 880, unit: 'lb' })).toBe(
      'Weight is too high. Enter 45 to 880 lb',
    );
  });

  it('gives a generic line for a key it does not know, never the key', () => {
    expect(formMessage('form.nope.missing')).toBe('Check this field');
    expect(formMessage('toString')).toBe('Check this field');
  });

  it('gives nothing for no key', () => {
    expect(formMessage(undefined)).toBeUndefined();
    expect(formMessage('')).toBeUndefined();
  });

  it('has text for every key', () => {
    for (const key of Object.keys(formMessages)) expect(formMessage(key, { min: 1, max: 2, unit: 'kg' })).toBeTruthy();
  });

  it('writes limits as people read them when given, such as feet and inches', () => {
    expect(
      formMessage('form.height.tooHigh', { min: 35, max: 98, unit: 'in', minText: `2'11"`, maxText: `8'2"` }),
    ).toBe(`Height is too high. Enter 2'11" to 8'2"`);
    expect(formMessage('form.height.tooLow', { min: 35, max: 98, unit: 'in', minText: `2'11"`, maxText: `8'2"` })).toBe(
      `Height is too low. Enter 2'11" to 8'2"`,
    );
    expect(formMessage('form.height.imperialFormat')).toBe(`Enter feet and inches, like 5'8"`);
  });
});
