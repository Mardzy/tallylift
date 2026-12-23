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
  /\b(Bearer|Basic|token)\s+[A-Za-z0-9._~+/=-]{16,}/gi,
  // key=value pairs such as ?token=..., access_token=..., api-key=..., password=...
  /\b((?:access[_-]?|auth[_-]?|api[_-]?|private[_-]?)?(?:token|key|secret|password|passwd|pwd))=[^\s&"'#]+/gi,
  // credentials in a URL: https://user:secret@host
  /(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+:[^\s/@]+@/gi,
];

const REDACTED = '[removed]';

const replacement = (match: string, prefix?: string) => {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(match)) return `${prefix}${REDACTED}@`; // keep the scheme of a URL
  const key = /^([\w-]+)=/.exec(match)?.[1];
  return key ? `${key}=${REDACTED}` : REDACTED;
};

/** Hides anything that looks like a token or API key. */
export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce((out, pattern) => out.replace(pattern, replacement), text);
}

/**
 * The plain text to paste into an issue: app version, platform, route, and the error's message and stack.
 * Takes exactly these four fields, so state, files and settings cannot leak in, and removes token-like strings
 * (tokens, key=value secrets, URL credentials) from the error text. The error message and the route are still
 * included as they are: a message from `lib/` can name a typed value, so the screen tells the user to look first.
 */
export function buildDiagnostics({ version, platform, route, error }: DiagnosticsInput): string {
  const lines = [
    `App version: ${version}`,
    `Platform: ${platform}`,
    `Route: ${redactSecrets(route)}`,
    `Error: ${redactSecrets(`${error.name}: ${error.message}`)}`,
    '',
    redactSecrets(error.stack ?? '(no stack)'),
  ];
  return lines.join('\n');
}
