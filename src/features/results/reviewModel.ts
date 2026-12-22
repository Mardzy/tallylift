import type { Proposal, ReviewData, ReviewLift, Trend } from '../../../lib/types';

/** A paragraph, or the consecutive bullets of the analysis gathered into one list. */
export type AnalysisBlock = { kind: 'text'; text: string } | { kind: 'list'; items: string[] };

/** The analysis lines as blocks: consecutive bullets become one list. */
export function analysisBlocks(analysis: ReviewData['analysis']): AnalysisBlock[] {
  const blocks: AnalysisBlock[] = [];
  for (const { text, bullet } of analysis) {
    const last = blocks.at(-1);
    if (bullet && last?.kind === 'list') last.items.push(text);
    else blocks.push(bullet ? { kind: 'list', items: [text] } : { kind: 'text', text });
  }
  return blocks;
}

/** Finished sessions in the whole period. */
export const totalSessions = (weeks: ReviewData['weeks']): number => weeks.reduce((n, w) => n + w.sessions, 0);

/** The busiest week's count, at least 1 so a bar's maximum is never 0. */
export const busiestWeek = (weeks: ReviewData['weeks']): number => Math.max(1, ...weeks.map(w => w.sessions));

export interface LiftGroup {
  session: string;
  lifts: ReviewLift[];
}

/** The lifts under their session, sessions in the order they first appear (the data is already in split order). */
export function groupLifts(lifts: readonly ReviewLift[]): LiftGroup[] {
  const groups = new Map<string, ReviewLift[]>();
  for (const lift of lifts) groups.set(lift.session, [...(groups.get(lift.session) ?? []), lift]);
  return [...groups].map(([session, items]) => ({ session, lifts: items }));
}

export type DecisionTone = 'success' | 'danger' | 'warning' | 'subtle';

/** Badge tone by the decision's first word: applied or accepted, declined or rejected, undecided, anything else. */
export function decisionTone(decision: Proposal['decision']): DecisionTone {
  const word = decision.toLowerCase();
  if (word.startsWith('applied') || word.startsWith('accepted')) return 'success';
  if (word.startsWith('declined') || word.startsWith('rejected')) return 'danger';
  if (word.startsWith('undecided')) return 'subtle';
  return 'warning';
}

export type TrendTone = 'success' | 'informative' | 'danger';

const TREND_TONES: Record<Exclude<Trend, 'once'>, TrendTone> = { up: 'success', flat: 'informative', down: 'danger' };

/** The badge tone of a trend. A lift done once has no trend, so no badge. */
export const trendTone = (trend: Exclude<Trend, 'once'>): TrendTone => TREND_TONES[trend];
