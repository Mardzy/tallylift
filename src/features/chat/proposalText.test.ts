import { describe, expect, it } from 'vitest';
import { proposalText } from './proposalText';

describe('proposalText', () => {
  it('asks to log one set, with the numbers it will log', () => {
    const text = proposalText(
      [{ tool: 'log_sets', input: { exercise: 'Underhand Lat Pulldown', sets: [{ load: 50, reps: 7 }] } }],
      'untyped_numbers',
      'metric',
    );
    expect(text).toMatchObject({
      title: 'Log Underhand Lat Pulldown 50 kg × 7?',
      lines: [],
      apply: 'Log it',
      note: "You didn't type these numbers, so they wait for your OK.",
    });
  });

  it('lists each set when there are several, in the person’s units', () => {
    const text = proposalText(
      [
        {
          tool: 'log_sets',
          input: {
            sets: [
              { load: 110, reps: 10 },
              { bodyweight: true, load: 10, reps: 8 },
            ],
          },
        },
      ],
      'untyped_numbers',
      'imperial',
    );
    expect(text.title).toBe('Log 110 lb × 10, BW+10 lb × 8?');
    expect(text.lines).toEqual(['+ 110 lb × 10', '+ BW+10 lb × 8']);
  });

  it('asks for a changed set and a bodyweight', () => {
    expect(proposalText([{ tool: 'edit_set', input: { set: 2, reps: 9 } }], 'untyped_numbers', 'metric').title).toBe(
      'Change set 2 to 9 reps?',
    );
    expect(
      proposalText(
        [{ tool: 'add_bodyweight', input: { date: '2026-12-22', value: 82.4 } }],
        'untyped_numbers',
        'metric',
      ).title,
    ).toBe('Add bodyweight 82.4 kg?');
  });

  it('shows what the person saw and what it becomes for a changed set, and a real minus', () => {
    const text = proposalText(
      [
        {
          tool: 'edit_set',
          input: { exercise: 'Bench Press', set: 2, reps: 9, load: 60, expected: { load: 60, reps: 8 } },
        },
      ],
      'untyped_numbers',
      'metric',
    );
    expect(text.title).toBe('Change Bench Press set 2 to 60 kg × 9?');
    expect(text.lines).toEqual(['− 60 kg × 8', '+ 60 kg × 9']);
    const bw = proposalText(
      [{ tool: 'log_sets', input: { sets: [{ bodyweight: true, load: -20, reps: 5 }] } }],
      'untyped_numbers',
      'metric',
    );
    expect(bw.title).toBe('Log BW−20 kg × 5?');
  });

  it('folds several calls into one card with a line each', () => {
    const text = proposalText(
      [
        { tool: 'log_sets', input: { sets: [{ load: 50, reps: 7 }] } },
        { tool: 'add_bodyweight', input: { value: 80 } },
      ],
      'write_cap',
      'metric',
    );
    expect(text).toMatchObject({ title: 'Apply 2 changes?', apply: 'Apply all' });
    expect(text.lines).toEqual(['+ Log 50 kg × 7', '+ Add bodyweight 80 kg']);
  });

  it('falls back to a plain question for a tool it does not know, and says nothing extra for a confirm-tier call', () => {
    const text = proposalText([{ tool: 'brand_new', input: {} }], 'confirm_tier', 'metric');
    expect(text).toEqual({ title: 'Apply this change?', lines: [], apply: 'Apply' });
  });
});
