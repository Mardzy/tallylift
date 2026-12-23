/** What the crash screen may put in a report. Nothing else is ever read: no files, settings, tokens or keys. */
export interface DiagnosticsInput {
  version: string;
  platform: string;
  route: string;
  error: Error;
}

const REDACTED = '[removed]';

/** A name that holds a credential: token, secret, password, api key, authorization, credential, any key. */
const SECRET_NAME =
  '(?:[\\w-]*(?:token|secret|password|passwd|pwd|apikey|authorization|credential)[\\w-]*|(?:[\\w-]*[_-])?key)';

type Rule = [pattern: RegExp, replace: string];

/**
 * Credentials that could end up in an error message, stack or route, replaced before the text leaves the screen.
 * General rules first (the value after any secret-looking name, in JSON, key=value and header form), then the
 * shapes that have no name in front of them.
 */
const RULES: Rule[] = [
  // "access_token": "abc"   'x-api-key': 'abc'
  [new RegExp(`(["']?${SECRET_NAME}["']?\\s*:\\s*)(["'])(?:(?!\\2).)*\\2`, 'gi'), `$1"${REDACTED}"`],
  // token=abc   x-api-key: abc   Authorization: Bearer abc   client_secret=abc
  [
    new RegExp(`(\\b${SECRET_NAME}\\s*[=:]\\s*)(?:(?:Bearer|Basic|Digest|Token)\\s+)?[^\\s&;,"')\\]}]+`, 'gi'),
    `$1${REDACTED}`,
  ],
  // https://user:pa@ss@host: everything up to the last @ before the path is the login
  [/(\b[a-z][a-z0-9+.-]*:\/\/)[^\s/:@]+:[^\s/]*@/gi, `$1${REDACTED}@`],
  [/\bBearer\s+[\w.~+/=-]+/gi, REDACTED],
  [/\bBasic\s+(?=[A-Za-z0-9+/]*[0-9=])[A-Za-z0-9+/=]{6,}/g, REDACTED],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/g, REDACTED],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, REDACTED],
  [/\bsk-[A-Za-z0-9_-]{16,}/g, REDACTED],
];

/** Hides anything that looks like a token, password or API key. */
export function redactSecrets(text: string): string {
  return RULES.reduce((out, [pattern, replace]) => out.replace(pattern, replace), text);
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
