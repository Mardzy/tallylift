// Parse one review file (athletes/<id>/reviews/<id>.md), as /coach:review writes it.
// Pure functions, no file access.
//
//   ---
//   from: 2026-11-10
//   to: 2026-12-08
//   mock: true                  (optional: a dry run, nothing asked or applied)
//   ---
//   ## Analysis
//   Paragraphs, or "- " bullets.
//   ## Proposals
//   1. [point] Supinated Cuff Pressdown: set 2 one step under set 1
//      - Why: set 2 (14.7) was heavier than set 1 (12.5)
//      - Decision: applied 2026-12-08
//   ## Report
//   ```text
//   (the stats report, verbatim)
//   ```
import { field, section } from './parse-log.ts';
import type { ParsedReview, Proposal } from './types.ts';

const plain = (s: string): string => s.replace(/\*\*|__|`/g, '').trim();

function analysis(text: string): ParsedReview['analysis'] {
  const out: ParsedReview['analysis'] = [];
  for (const block of text.trim().split(/\n\s*\n/)) {
    const lines = block
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean);
    if (lines.every(l => /^[-*]\s/.test(l))) lines.forEach(l => out.push({ text: plain(l.slice(2)), bullet: true }));
    else if (lines.length) out.push({ text: plain(lines.join(' ')), bullet: false });
  }
  return out;
}

function proposal(item: string): Proposal {
  const [head = '', ...rest] = item.split('\n');
  const sub = (name: string): string =>
    plain(rest.find(l => new RegExp(`^\\s*[-*]\\s*${name}:`, 'i').test(l))?.replace(/^[^:]+:/, '') ?? '');
  const kind = head.match(/^\s*\[(point|structural)\]/i)?.[1]?.toLowerCase() === 'structural' ? 'structural' : 'point';
  return {
    kind,
    change: plain(head.replace(/^\s*\[\w+\]\s*/, '')),
    why: sub('why'),
    decision: sub('decision') || 'undecided',
  };
}

export function parseReview(markdown: string): ParsedReview {
  const md = markdown.replace(/\r\n?/g, '\n');
  const front = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const report = section(md, 'Report');
  return {
    from: field(front, 'from') ?? '',
    to: field(front, 'to') ?? '',
    mock: field(front, 'mock') === 'true',
    analysis: analysis(section(md, 'Analysis')),
    proposals: section(md, 'Proposals')
      .split(/^\d+\.\s+/m)
      .slice(1)
      .map(proposal),
    report: (report.match(/```[^\n]*\n([\s\S]*?)```/)?.[1] ?? report).replace(/\s+$/, ''),
  };
}
