/** What the crash screen may put in a report. Nothing else is ever read: no files, settings, tokens or keys. */
export interface DiagnosticsInput {
  version: string;
  platform: string;
  route: string;
  error: Error;
}

/** Credentials that could end up in an error message or stack, replaced before the text leaves the screen. */
const SECRET_PATTERNS = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/g,
  /\bsk-[A-Za-z0-9_-]{16,}/g,
  /\b(Bearer|token)\s+[A-Za-z0-9._~+/=-]{16,}/gi,
];

const REDACTED = '[removed]';

/** Hides anything that looks like a token or API key. */
export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce((out, pattern) => out.replace(pattern, REDACTED), text);
}

/**
 * The plain text to paste into an issue: app version, platform, route, and the error's message and stack.
 * Takes exactly these four fields, so state, files and settings cannot leak in, and removes token-like strings
 * from the error text in case one was in a message.
 */
export function buildDiagnostics({ version, platform, route, error }: DiagnosticsInput): string {
  const lines = [
    `App version: ${version}`,
    `Platform: ${platform}`,
    `Route: ${route}`,
    `Error: ${redactSecrets(`${error.name}: ${error.message}`)}`,
    '',
    redactSecrets(error.stack ?? '(no stack)'),
  ];
  return lines.join('\n');
}
