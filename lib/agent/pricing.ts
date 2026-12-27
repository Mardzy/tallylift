// What a reply from Claude cost (#977), worked out from the token counts the API sends with it, at Anthropic's list
// prices (https://platform.claude.com/docs/en/about-claude/pricing, checked 2026-12-27). An estimate: the real bill
// is only in the Claude Console, which a normal API key cannot read. A model added to MODELS needs a row here.

/** US dollars per million tokens. */
export interface Price {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
}

const OPUS_5: Price = { input: 5, cacheWrite: 6.25, cacheRead: 0.5, output: 25 };

/** The models the app asks for, and those a server-side fallback may answer with. */
export const PRICES: Record<string, Price> = {
  'claude-opus-5-5': { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 },
  'claude-sonnet-5-5': { input: 2, cacheWrite: 2.5, cacheRead: 0.1, output: 10 },
  'claude-haiku-5-5': { input: 0.1, cacheWrite: 0.125, cacheRead: 0.01, output: 0.5 },
  'claude-opus-5': OPUS_5,
  'claude-opus-4-8': OPUS_5,
  'claude-opus-4-7': OPUS_5,
  'claude-sonnet-5': { input: 2, cacheWrite: 2.5, cacheRead: 0.2, output: 10 },
  'claude-sonnet-4-6': { input: 3, cacheWrite: 3.75, cacheRead: 0.3, output: 15 },
  'claude-haiku-4-5': { input: 1, cacheWrite: 1.25, cacheRead: 0.1, output: 5 },
};

/** Haiku 5.5 charges more for a whole request whose prompt is over this many tokens. */
const LONG_PROMPT_TOKENS = 100_000;
const LONG_PRICES: Record<string, Price> = {
  'claude-haiku-5-5': { input: 0.5, cacheWrite: 0.625, cacheRead: 0.05, output: 2.5 },
};

export interface TokenCounts {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}
/** The API's `usage`. `iterations` lists each model that worked on the request, when a fallback stepped in. */
export interface Usage extends TokenCounts {
  iterations?: (TokenCounts & { type: string; model?: string | null })[] | null;
}

/** The price list's name for a model id, which may carry a date (`claude-haiku-4-5-20251001`). */
const priceKey = (model: string): string => model.replace(/-\d{8}$/, '');

function costOfTokens(model: string, tokens: TokenCounts): number | null {
  const input = tokens.input_tokens ?? 0;
  const write = tokens.cache_creation_input_tokens ?? 0;
  const read = tokens.cache_read_input_tokens ?? 0;
  const key = priceKey(model);
  const price = (input + write + read > LONG_PROMPT_TOKENS ? LONG_PRICES[key] : undefined) ?? PRICES[key];
  if (!price) return null;
  const output = tokens.output_tokens ?? 0;
  return (input * price.input + write * price.cacheWrite + read * price.cacheRead + output * price.output) / 1e6;
}

/**
 * The cost in US dollars of one request. `asked` is the model the app named; `served` the one the reply names, which a
 * fallback changes. A model with no price is counted at the asked model's price rather than left out.
 */
export function costOf(asked: string, served: string, usage: Usage): number {
  const price = (model: string, tokens: TokenCounts) => costOfTokens(model, tokens) ?? costOfTokens(asked, tokens) ?? 0;
  const parts = usage.iterations ?? [];
  if (parts.length === 0) return price(served, usage);
  // A model that declined before writing anything is left out. Anthropic bills a few kinds of decline (bio,
  // frontier_llm, reasoning_extraction), which `usage` does not tell apart, so the estimate is a little low for those;
  // without a fallback the declined request is counted, a little high for the kinds that are free.
  const fellBack = parts.some(part => part.type === 'fallback_message');
  return parts
    .filter(part => !(fellBack && part.type === 'message' && !part.output_tokens))
    .reduce((sum, part) => sum + price(part.model ?? asked, part), 0);
}
