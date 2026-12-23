/** A piece of an answer: words, or a button to a screen of the app. */
export type AnswerPart = { kind: 'text'; text: string } | { kind: 'link'; label: string; hash: string };

/** Bounded label and target, and no `[` inside a label, so a long run of brackets parses in linear time. */
const LINK = /\[([^[\]\n]{0,120})\]\(([^()\s]{0,200})\)/g;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isRealDay = (day: string): boolean => {
  if (!DAY.test(day)) return false;
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

/**
 * The app route a link target stands for, or null when it is not one (an external URL, an unknown or malformed
 * `#/` route). Only these routes become buttons; `#/results/<day>` is the spec's name for a day, Results' route is
 * `#/history/<day>`.
 */
export function answerRoute(target: string): string | null {
  if (!target.startsWith('#/')) return null;
  const [, first, second, ...rest] = target.split('/');
  if (rest.length > 0) return null;
  if (first === 'today' && second === undefined) return '#/today';
  if (first === 'history' || first === 'results') {
    if (second === undefined) return '#/history';
    return isRealDay(second) ? `#/history/${second}` : null;
  }
  return null;
}

/**
 * Splits an answer into words and link buttons. A Markdown link to a known app route is a link part; any other link
 * keeps only its label as text, so the model can never put an external address on screen. Never HTML.
 */
export function parseAnswer(text: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  const pushText = (value: string) => {
    if (!value) return;
    const prev = parts.at(-1);
    if (prev?.kind === 'text') prev.text += value;
    else parts.push({ kind: 'text', text: value });
  };
  for (const match of text.matchAll(LINK)) {
    // An image (`![alt](…)`) is never a button: its alt text stays, the `!` goes.
    const image = match.index > last && text[match.index - 1] === '!';
    pushText(text.slice(last, image ? match.index - 1 : match.index));
    last = match.index + match[0].length;
    const [, label = '', target = ''] = match;
    const hash = answerRoute(target);
    if (!image && hash && label.trim()) parts.push({ kind: 'link', label: label.trim(), hash });
    else pushText(label);
  }
  pushText(text.slice(last));
  return parts;
}
