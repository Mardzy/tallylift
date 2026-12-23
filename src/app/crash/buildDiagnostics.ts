/** What the crash screen may put in a report. Nothing else is ever read: no files, settings, tokens or keys. */
export interface DiagnosticsInput {
  version: string;
  platform: string;
  route: string;
  error: Error;
}

const REDACTED = '[removed]';
/** Shown instead of a field that could not be made safe: never the raw text. */
const UNSAFE = '[could not be shown safely]';
/** Longest text redacted: a minified bundle line or a base64 blob must not slow the crash screen down. */
const MAX_TEXT = 20_000;
const MAX_ROUTE = 2_000;

/**
 * A word that names a credential, found without scanning back over the word before it (that would be quadratic on
 * a long run of letters): token, secret, password, api key, authorization, credential, or a `key` of its own
 * (private_key, x-api-key; not monkey). Up to 32 more name characters may follow it (token_type, secretAccessKey).
 */
const SECRET_NAME =
  '(?:token|secret|password|passwd|pwd|api[_-]?key|authorization|credential|(?<![A-Za-z0-9])key)[\\w-]{0,32}';

type Rule = [pattern: RegExp, replace: string];

/**
 * Credentials that could end up in an error message, stack or route, replaced before the text leaves the screen.
 * General rules first (the value after any secret-looking name, in JSON, key=value and header form), then the
 * shapes that have no name in front of them. What no shape can catch stays: a secret inside a URL path
 * (/api/token/abc), and the words after the first space of an unquoted value (password: my pass word).
 */
const RULES: Rule[] = [
  // Authorization: Digest username="u", response="r": the rest of the line is the credential
  [/\bDigest\s+[^\r\n]+/gi, REDACTED],
  // "access_token": "abc"   'x-api-key': 'a\'b'   secret="a b"   password = "my pass word" (escaped quotes stay inside)
  [new RegExp(`(${SECRET_NAME}["']?\\s*[:=]\\s*)(["'])(?:\\\\.|(?!\\2)[^\\\\])*\\2`, 'gi'), `$1"${REDACTED}"`],
  // token=abc   x-api-key: abc   Authorization: Bearer abc   client_secret=abc
  [
    new RegExp(
      `(${SECRET_NAME}["']?\\s*[=:]\\s*)(?!\\[removed\\])(?:(?:Bearer|Basic|Token)\\s+)?[^\\s&;,"')\\]}]+`,
      'gi',
    ),
    `$1${REDACTED}`,
  ],
  // https://user:pa@ss@host: everything up to the last @ before the path is the login
  [/(:\/\/)[^\s/:@]+:[^\s/]*@/g, `$1${REDACTED}@`],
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

/** One field, cut to `max` characters and redacted; anything that is not a string becomes a placeholder, never raw. */
function safeField(value: unknown, max: number): string {
  if (typeof value !== 'string') return UNSAFE;
  return redactSecrets(value.length > max ? `${value.slice(0, max)} [truncated]` : value);
}

/**
 * The plain text to paste into an issue: app version, platform, route, and the error's message and stack.
 * Takes exactly these four fields, so state, files and settings cannot leak in, and removes token-like strings
 * (tokens, key=value secrets, URL logins) from the error text. The error message and the route are still
 * included as they are: a message from `lib/` can name a typed value, so the screen tells the user to look first.
 */
export function buildDiagnostics({ version, platform, route, error }: DiagnosticsInput): string {
  const lines = [
    `App version: ${version}`,
    `Platform: ${platform}`,
    `Route: ${safeField(route, MAX_ROUTE)}`,
    `Error: ${safeField(`${error.name}: ${error.message}`, MAX_TEXT)}`,
    '',
    safeField(error.stack ?? '(no stack)', MAX_TEXT),
  ];
  return lines.join('\n');
}
