// Why a command failed: the code on every `{ ok: false }` result. Codes only (Code rule 3): a feature's strings.ts
// turns each into words, and the chat agent reads the code and its detail to decide what to ask or do next.

export const FAILURE_CODES = [
  /** The input doesn't match the command's schema; `detail.issues` says where. Nothing was read or written. */
  'invalid_input',
  /** A named thing (exercise, day, split, set) isn't in the data folder. */
  'not_found',
  /** A name matches more than one thing; `detail.candidates` lists them. */
  'ambiguous',
  /** Something with that name or on that day is already there. */
  'already_exists',
  /** The file changed elsewhere since it was read (another device, the coach plugin); reload and try again. */
  'stale',
  /** The change would break the coach plugin's file format (lib/store/CONTRACT.md). */
  'refused_format',
] as const;

export type FailureCode = (typeof FAILURE_CODES)[number];

/** One place where the input failed its schema: the path into the input and zod's issue code, never its message. */
export interface InputIssue {
  path: (string | number)[];
  code: string;
  /** For `unrecognized_keys`: the keys that aren't in the schema. */
  keys?: string[];
}

/** What a failure carries besides its code. Every field is a value, never a sentence. */
export interface FailureDetail {
  issues?: InputIssue[];
  candidates?: string[];
  /** The file the failure is about, relative to the data folder. */
  path?: string;
  /** Why, when one code covers several causes: `has_sets`, `has_other` (warm-ups, cardio or notes), `taken`, `past`, `program_not_active`. */
  reason?: string;
}
