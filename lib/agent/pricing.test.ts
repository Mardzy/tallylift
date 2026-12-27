import { describe, expect, it } from 'vitest';
import { MODELS } from './client.ts';
import { costOf, PRICES } from './pricing.ts';

const million = { input_tokens: 1e6, output_tokens: 1e6 };

describe('costOf', () => {
  it('has a price for every model the person can pick', () => {
    for (const model of MODELS) expect(PRICES[model]).toBeDefined();
  });

  it('adds input, output, cache writes and cache reads at their own prices', () => {
    const usage = { ...million, cache_creation_input_tokens: 1e6, cache_read_input_tokens: 1e6 };
    expect(costOf('claude-opus-5-5', 'claude-opus-5-5', usage)).toBeCloseTo(4 + 20 + 5 + 0.2);
  });

  it('treats missing and null counts as none', () => {
    expect(
      costOf('claude-sonnet-5-5', 'claude-sonnet-5-5', { input_tokens: 1000, cache_read_input_tokens: null }),
    ).toBeCloseTo(0.002);
  });

  it('charges Haiku 5.5 its long-prompt price over 100,000 tokens, counting cached ones', () => {
    const haiku = 'claude-haiku-5-5';
    expect(costOf(haiku, haiku, { input_tokens: 100_000 })).toBeCloseTo(0.01);
    expect(costOf(haiku, haiku, { input_tokens: 1, cache_read_input_tokens: 100_000 })).toBeCloseTo(0.0050005);
  });

  it('prices the model that served, with or without a date in its id', () => {
    expect(costOf('claude-opus-5-5', 'claude-haiku-4-5-20251001', million)).toBeCloseTo(6);
  });

  it('counts an unknown model at the asked model’s price', () => {
    expect(costOf('claude-opus-5-5', 'claude-next', million)).toBeCloseTo(24);
  });

  it('sums a fallback’s attempts, leaving out one that declined before writing', () => {
    const iterations = [
      { type: 'message', model: 'claude-opus-5-5', input_tokens: 1e6, output_tokens: 0 },
      { type: 'fallback_message', model: 'claude-opus-4-8', ...million },
    ];
    expect(costOf('claude-opus-5-5', 'claude-opus-4-8', { ...million, iterations })).toBeCloseTo(30);
    iterations[0]!.output_tokens = 1e6;
    expect(costOf('claude-opus-5-5', 'claude-opus-4-8', { ...million, iterations })).toBeCloseTo(54);
  });
});
