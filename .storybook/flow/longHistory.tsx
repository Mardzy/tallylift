import type { Decorator } from '@storybook/react-vite';
import { useState } from 'react';
import { saveDemoFiles } from '../../src/app/dataFolder';
import { sampleFiles } from '../../src/data/sample';

const DAY_MS = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The newest of the made-up days, a week before the sample data's planned day (2026-12-11). */
const NEWEST = Date.parse('2026-12-04T00:00:00Z');
/** Made-up logs, one every two weeks, going back from `NEWEST`. */
const OLDER_DAYS = 28;
/** Made-up weekly reviews, one every four weeks, going back from `NEWEST`. */
const OLDER_REVIEWS = 9;

/** One made-up Pull A day: the sample's exercises with a load that creeps up over time. */
function logOf(date: string, n: number): string {
  const load = 40 + n;
  return [
    '---',
    `date: ${date}`,
    'session: Pull A',
    'status: done',
    '---',
    '',
    '## Plan',
    `- Underhand Lat Pulldown: ${load} x 10, ${load - 10} x 10`,
    '- Cable Curl: 20 x 9, 15 x 10',
    '',
    '## Actual',
    `- Underhand Lat Pulldown: ${load}x10, ${load - 10}x9`,
    '- Cable Curl: 20x9, 15x10',
    '',
  ].join('\n');
}

/** One made-up weekly review's text. `makeLongHistory` names the file `<year>-W<week>`, a simple count of weeks that nothing parses. */
function reviewOf(from: string, to: string): string {
  return [
    '---',
    `from: ${from}`,
    `to: ${to}`,
    '---',
    `# Sam, review, ${from} to ${to}`,
    '',
    '## Analysis',
    'Made-up text for the Results flow stories.',
    '',
    '## Proposals',
    '1. [point] Keep every load for another week',
    '   - Why: the reps are still climbing.',
    '   - Decision: applied',
    '',
  ].join('\n');
}

/** The made-up history's size, for the steps that count what is drawn. */
export interface LongHistory {
  files: Record<string, string>;
  /** How many months have a logged day, the sample's December included. */
  months: number;
  /** How many weekly reviews exist, the sample's included. */
  reviews: number;
  /** The label of the oldest month, as Results draws it. */
  oldestMonth: string;
}

const MONTH_NAMES = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'];

/** The sample data (Sam) plus about a year of made-up earlier days and reviews. Nothing here is real training data. */
export function makeLongHistory(): LongHistory {
  const files: Record<string, string> = { ...sampleFiles };
  const months = new Set(['2026-12']);
  let oldest = NEWEST;
  for (let i = 1; i <= OLDER_DAYS; i++) {
    const at = NEWEST - i * 14 * DAY_MS;
    const date = iso(at);
    files[`athletes/sam/log/${date}.md`] = logOf(date, OLDER_DAYS - i);
    months.add(date.slice(0, 7));
    oldest = at;
  }
  for (let i = 1; i <= OLDER_REVIEWS; i++) {
    const to = iso(NEWEST - i * 28 * DAY_MS);
    const from = iso(NEWEST - i * 28 * DAY_MS - 9 * DAY_MS);
    const week =
      Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${to.slice(0, 4)}-01-01T00:00:00Z`)) / (7 * DAY_MS)) + 1;
    files[`athletes/sam/reviews/${to.slice(0, 4)}-W${String(week).padStart(2, '0')}.md`] = reviewOf(from, to);
  }
  const reviews = Object.keys(files).filter(path => path.includes('/reviews/')).length;
  const [year = '', month = '1'] = iso(oldest).split('-');
  return { files, months: months.size, reviews, oldestMonth: `${MONTH_NAMES[Number(month) - 1]} ${year}` };
}

/** The history the stories count against, made once. */
export const longHistory = makeLongHistory();

export function LongHistory({ children }: { children: React.ReactNode }) {
  // Saved in the first render, after the seed and before the app reads its files. Saving again is harmless, so
  // StrictMode's second run changes nothing.
  useState(() => saveDemoFiles(longHistory.files));
  return <>{children}</>;
}

/**
 * Sam's data with about a year of made-up earlier days and reviews, for the stories that need Results to window its
 * list. Use it as `decorators: flowDecoratorsWith(withLongHistory)`: it must sit inside the seed, which resets the files.
 */
export const withLongHistory: Decorator = (Story, context) => (
  <LongHistory key={context.id}>
    <Story />
  </LongHistory>
);
