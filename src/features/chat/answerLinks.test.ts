import { describe, expect, it } from 'vitest';
import { answerRoute, parseAnswer } from './answerLinks';

describe('answerRoute', () => {
  it('knows a day, Results and Train', () => {
    expect(answerRoute('#/history/2026-12-16')).toBe('#/history/2026-12-16');
    expect(answerRoute('#/results/2026-12-16')).toBe('#/history/2026-12-16');
    expect(answerRoute('#/history')).toBe('#/history');
    expect(answerRoute('#/today')).toBe('#/today');
  });
  it.each([
    'https://example.com',
    'http://example.com/#/history/2026-12-16',
    'javascript:alert(1)',
    '//evil.test',
    '#/nowhere',
    '#/history/2026-13-40',
    '#/history/2026-02-30',
    '#/history/yesterday',
    '#/history/2026-12-16/extra',
    '#/today/x',
    '',
  ])('rejects %j', target => {
    expect(answerRoute(target)).toBeNull();
  });
});

describe('parseAnswer', () => {
  it('keeps plain text as one part', () => {
    expect(parseAnswer('Bench was 80 for 8.')).toEqual([{ kind: 'text', text: 'Bench was 80 for 8.' }]);
  });
  it('makes a link button of a Markdown link to a known route', () => {
    expect(parseAnswer('You did it. [Open Wed 16 Dec](#/results/2026-12-16)')).toEqual([
      { kind: 'text', text: 'You did it. ' },
      { kind: 'link', label: 'Open Wed 16 Dec', hash: '#/history/2026-12-16' },
    ]);
  });
  it('renders an external link or an unknown route as its label only', () => {
    expect(parseAnswer('See [the site](https://example.com) and [x](#/nowhere).')).toEqual([
      { kind: 'text', text: 'See the site and x.' },
    ]);
  });
  it('leaves an unfinished link as typed while it streams', () => {
    expect(parseAnswer('Done [Open Wed')).toEqual([{ kind: 'text', text: 'Done [Open Wed' }]);
  });
  it('does not turn HTML into anything but text', () => {
    expect(parseAnswer('<a href="https://x.test">go</a>')).toEqual([
      { kind: 'text', text: '<a href="https://x.test">go</a>' },
    ]);
  });
  it('drops an empty label', () => {
    expect(parseAnswer('[](#/today)')).toEqual([]);
  });
});
