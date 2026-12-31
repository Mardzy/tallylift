import { describe, expect, test } from 'vitest';
import { parseVoiceCommand } from './voice-phrases.ts';

const metric = (heard: string) => parseVoiceCommand(heard, 'metric');

describe('a set', () => {
  test.each([
    ['80 for 8', '80', 8],
    ['80 by 8.', '80', 8],
    ['80x8', '80', 8],
    ['80 × 8', '80', 8],
    ['80 kilos for eight reps', '80', 8],
    ['62 point 5 for 10', '62.5', 10],
    ['62,5 kg times 10', '62.5', 10],
    ['bodyweight for 12', 'BW', 12],
    ['body weight plus 10 for 6', 'BW+10', 6],
    ['bw minus 20 kilos for 6', 'BW-20', 6],
  ])('%s', (heard, load, reps) => {
    expect(metric(heard)).toEqual({ kind: 'set', load, reps });
  });

  test('reps alone leave the weight to what is due', () => {
    expect(metric('8 reps')).toEqual({ kind: 'set', reps: 8 });
  });

  test('a unit that is not the person’s own is not guessed at', () => {
    expect(metric('80 pounds for 8')).toEqual({ kind: 'unknown', why: 'unit' });
    expect(metric('80 for 0')).toEqual({ kind: 'unknown', why: 'zero' });
    expect(metric('10 x 8')).toEqual({ kind: 'unknown', why: 'numbers' });
    expect(metric('hello')).toEqual({ kind: 'unknown' });
    expect(parseVoiceCommand('180 pounds for 8', 'imperial')).toEqual({ kind: 'set', load: '180', reps: 8 });
  });

  test.each([
    '80',
    '80 8',
    '1,000 for 8',
    '1,800 for 8',
    '3 times 10',
    '5x5',
    '80 to 8',
    '8048',
    '80 for 0',
    'I did 80 for 8 or maybe 7',
    'constructor',
    '',
  ])('nothing is made of "%s"', heard => {
    expect(metric(heard).kind).toBe('unknown');
  });
});

test.each([
  ["What's next?", 'next'],
  ['last time', 'last'],
  ['Undo', 'undo'],
  ['yes', 'yes'],
  ['cancel', 'no'],
])('%s is %s', (heard, kind) => {
  expect(metric(heard)).toEqual({ kind });
});
