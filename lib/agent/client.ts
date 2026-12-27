// The AI coach's connection to Claude (#126): the one place that knows the Anthropic SDK.
//
// - `ChatClient` is the small interface the loop uses, so tests inject a fake and nothing in CI needs a key.
// - `createChatClient` builds the real one from the person's own API key (kept on the device, #127).
// - `mapError` turns each SDK error class into a code (ERROR_CODES); the screens say it in words (#131).
// The key is never logged, put in an error or kept anywhere but the SDK's client.
import Anthropic from '@anthropic-ai/sdk';
import type { BetaMessageParam, BetaToolUnion } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { costOf } from './pricing.ts';

export const ERROR_CODES = [
  /** No key saved on this device. */
  'no_key',
  /** 401 or 403: the key is wrong or revoked. */
  'bad_key',
  /** The account has no credit left. */
  'no_credit',
  /** The device can't reach the API (offline, timed out: also a 408). */
  'offline',
  /** 429. `retryAfter`: seconds to wait, when the API said. */
  'rate_limited',
  /** 529, 503 or 504, or an overloaded error mid-stream: Claude is busy; try again soon. */
  'overloaded',
  /** The model declined the request (also after the server-side fallback). */
  'refused',
  /** The conversation or reply is too long for the model. */
  'too_long',
  /** Anything else; the details stay out of the code on purpose (they could echo the request). */
  'unknown',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** A failure of the connection, as a code. Its message is the code itself, so it can't leak the key or the chat. */
export class ChatClientError extends Error {
  readonly code: ErrorCode;
  readonly retryAfter: number | undefined;
  constructor(code: ErrorCode, retryAfter?: number) {
    super(code);
    this.name = 'ChatClientError';
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

/** A content block as the API sends and takes it. Opaque on purpose: thinking blocks must come back untouched. */
export type ContentBlock = { type: string; [key: string]: unknown };
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string | ContentBlock[];
}
export interface SystemBlock {
  type: 'text';
  text: string;
  cache_control?: { type: 'ephemeral' };
}
export interface ChatRequest {
  model: string;
  system: SystemBlock[];
  tools: unknown[];
  messages: ChatMessage[];
}
export interface ChatReply {
  content: ContentBlock[];
  /** `end_turn`, `tool_use`, `refusal`, `max_tokens`, `model_context_window_exceeded` … as the API says. */
  stopReason: string | null;
}

export interface ChatClient {
  /** One model call. `onText` gets the reply text as it streams. Rejects with ChatClientError. */
  send(request: ChatRequest, onText: (delta: string) => void, signal?: AbortSignal): Promise<ChatReply>;
}

export const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] as const;
export const DEFAULT_MODEL = MODELS[0];
/** The reply plus its thinking must fit; a gym chat needs far less. */
export const MAX_TOKENS = 16000;
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

const retryAfterOf = (error: Anthropic.APIError): number | undefined => {
  const seconds = Number(error.headers?.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
};

const STREAM_ERRORS: Record<string, ErrorCode> = {
  overloaded_error: 'overloaded',
  rate_limit_error: 'rate_limited',
  authentication_error: 'bad_key',
  permission_error: 'bad_key',
  billing_error: 'no_credit',
  request_too_large: 'too_long',
  timeout_error: 'offline',
  api_error: 'overloaded',
};
const mapStreamError = (error: Anthropic.APIError): ChatClientError =>
  new ChatClientError(STREAM_ERRORS[error.type ?? ''] ?? 'unknown');

/** The code for an error from the SDK (or anything else thrown while calling it). */
export function mapError(error: unknown): ChatClientError {
  if (error instanceof ChatClientError) return error;
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return new ChatClientError('bad_key');
  }
  if (error instanceof Anthropic.PaymentRequiredError) return new ChatClientError('no_credit');
  if (error instanceof Anthropic.RateLimitError) return new ChatClientError('rate_limited', retryAfterOf(error));
  if (error instanceof Anthropic.ContentTooLargeError) return new ChatClientError('too_long');
  if (error instanceof Anthropic.BadRequestError) {
    const text = error.message.toLowerCase();
    if (text.includes('credit balance')) return new ChatClientError('no_credit');
    if (text.includes('too long')) return new ChatClientError('too_long');
    return new ChatClientError('unknown');
  }
  if (error instanceof Anthropic.APIConnectionError || error instanceof Anthropic.RequestTimeoutError) {
    return new ChatClientError('offline');
  }
  // An error event inside a stream arrives as a plain APIError with no status; its `type` says what it is.
  if (
    error instanceof Anthropic.APIError &&
    error.status === undefined &&
    !(error instanceof Anthropic.APIUserAbortError)
  ) {
    return mapStreamError(error);
  }
  if (
    error instanceof Anthropic.OverloadedError ||
    error instanceof Anthropic.ServiceUnavailableError ||
    error instanceof Anthropic.GatewayTimeoutError
  ) {
    return new ChatClientError('overloaded');
  }
  if (error instanceof Anthropic.APIError && error.status === 529) return new ChatClientError('overloaded');
  return new ChatClientError('unknown');
}

export interface ChatClientOptions {
  /** The person's own key. Blank means none: every call fails with `no_key`. */
  apiKey: string | null | undefined;
  /** Another API address, for tests. */
  baseURL?: string;
  /** What a request cost in US dollars, an estimate (#977). Also called for a reply that was stopped or broke off. */
  onSpend?: (usd: number) => void;
}

// The key lives on the device and the calls come from it (Paul's decision), hence the browser flag.
const makeSdk = (apiKey: string, options: ChatClientOptions, extra: { maxRetries?: number } = {}): Anthropic =>
  new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
    ...(options.baseURL && { baseURL: options.baseURL }),
    ...extra,
  });

/**
 * Checks a key with one cheap call: the first entry of the model list (#127). Resolves when Anthropic accepts the
 * key; rejects with a ChatClientError (`bad_key`, `offline`, …) and never keeps or echoes the key. No retries, so a
 * person who is offline hears it at once.
 */
export async function checkApiKey(options: ChatClientOptions, signal?: AbortSignal): Promise<void> {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) throw new ChatClientError('no_key');
  try {
    await makeSdk(apiKey, options, { maxRetries: 0 }).models.list({ limit: 1 }, { signal });
  } catch (error) {
    throw mapError(error);
  }
}

/** The real client: Messages API, streamed, adaptive thinking at low effort, server-side fallback on refusals. */
export function createChatClient(options: ChatClientOptions): ChatClient {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) {
    return { send: () => Promise.reject(new ChatClientError('no_key')) };
  }
  const sdk = makeSdk(apiKey, options);
  return {
    async send(request, onText, signal) {
      let stream: ReturnType<typeof sdk.beta.messages.stream> | undefined;
      // Whatever had arrived is billed, so a stopped or broken reply is counted too.
      const report = (message = stream?.currentMessage) => {
        if (!message) return;
        try {
          options.onSpend?.(costOf(request.model, message.model, message.usage));
        } catch {
          // Counting is extra: a full storage must not turn a good reply into an error, or count it twice.
        }
      };
      try {
        stream = sdk.beta.messages.stream(
          {
            model: request.model,
            max_tokens: MAX_TOKENS,
            // Never `thinking: disabled` or a forced `tool_choice`: current models reject both.
            thinking: { type: 'adaptive' },
            output_config: { effort: 'low' },
            betas: [FALLBACK_BETA],
            fallbacks: 'default',
            system: request.system,
            tools: request.tools as BetaToolUnion[],
            messages: request.messages as BetaMessageParam[],
          },
          signal ? { signal } : undefined,
        );
        stream.on('text', onText);
        const message = await stream.finalMessage();
        report(message);
        return { content: message.content as unknown as ContentBlock[], stopReason: message.stop_reason };
      } catch (error) {
        report();
        throw mapError(error);
      }
    },
  };
}
