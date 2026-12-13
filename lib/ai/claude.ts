// The one Claude client for the app: food logging now, the exercise and review chat later.
// It runs on the user's own Anthropic API key, kept on this device only (see src/apiKey.ts).
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-5";

export function claudeClient(apiKey: string): Anthropic {
  // A personal app on the user's own device with the user's own key, so calling from the webview is fine.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

/** A photo picked in the app. It is sent once in the request and never written anywhere. */
export interface Photo {
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  base64: string;
}

/** Turns a user-facing error from the SDK into one short sentence. */
export function explainError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "Claude didn't accept the API key. Check it in Settings.";
  if (e instanceof Anthropic.RateLimitError) return "Claude is busy or the key hit its limit. Try again in a minute.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach Claude. Check your connection.";
  if (e instanceof Anthropic.APIError) return `Claude returned an error (${e.status ?? "unknown"}).`;
  return e instanceof Error ? e.message : String(e);
}
