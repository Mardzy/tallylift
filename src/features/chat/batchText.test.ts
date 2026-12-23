import { describe, expect, it } from 'vitest';
import { batchLines, isBatch } from './batchText';
import type { ChatItem } from './items';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;
const card = (calls: Proposal['calls'], reason: Proposal['reason'] = 'write_cap'): Proposal => ({
  key: 'k',
  kind: 'proposal',
  proposal: 'p1',
  reason,
  state: 'waiting',
  calls,
  units: 'metric',
});

describe('batchText', () => {
  it('knows the card of writes past the cap', () => {
    expect(isBatch(card([]))).toBe(true);
    expect(isBatch(card([], 'confirm_tier'))).toBe(false);
  });

  it('words each call the way its own card does', () => {
    const lines = batchLines(
      card([
        { tool: 'log_sets', input: { exercise: 'Cable Curl', sets: [{ load: 20, reps: 10 }] } },
        { tool: 'delete_set', input: { date: '2026-12-08', exercise: 'Cable Curl', set: 2 } },
        { tool: 'add_bodyweight', input: { value: 80 } },
      ]),
    );
    expect(lines).toEqual(['Log Cable Curl 20 kg × 10', 'Delete set 2', 'Add bodyweight 80 kg']);
  });

  it('says nothing more than the plain question for a tool it does not know', () => {
    expect(batchLines(card([{ tool: 'brand_new', input: {} }]))).toEqual(['Apply this change']);
  });
});
