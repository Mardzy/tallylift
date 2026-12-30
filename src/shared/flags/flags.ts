/** One feature flag: hides unfinished work that has landed on main. */
export interface FlagDefinition {
  /** On or off when the device has no override. */
  default: boolean;
  /** The issue that owns the flag; the flag is removed when that issue's feature ships. */
  issue: number;
  /** When the flag was added (YYYY-MM-DD). `pnpm flags` lists flags older than FLAG_MAX_AGE_DAYS. */
  added: string;
  /** What turning it on shows, for the developer screen. */
  description: string;
}

/**
 * Every flag the app knows. Add a flag here with its owner issue, gate the route or menu entry with it, and delete
 * it (and its checks) in the PR that ships the feature. See "Feature flags" in docs/conventions.md.
 */
export const FLAGS = {
  flagExample: {
    default: false,
    issue: 64,
    added: '2026-12-18',
    description: 'A placeholder screen at #/more/flag-example that proves route and menu gating',
  },
  voiceWorkout: {
    default: false,
    issue: 1029,
    added: '2026-12-31',
    description: 'Voice workout in the Train menu: hear the set that is due and log it by saying "80 for 8"',
  },
} as const satisfies Record<string, FlagDefinition>;

export type FlagName = keyof typeof FLAGS;
export const FLAG_NAMES = Object.keys(FLAGS) as FlagName[];

/** Days after which a flag shows up in `pnpm flags` as overdue for removal. */
export const FLAG_MAX_AGE_DAYS = 60;

/** Flags older than `maxDays` on `today`, oldest first. */
export function staleFlags(
  flags: Record<string, FlagDefinition>,
  today: Date,
  maxDays = FLAG_MAX_AGE_DAYS,
): { name: string; issue: number; days: number }[] {
  const day = 24 * 60 * 60 * 1000;
  return Object.entries(flags)
    .map(([name, f]) => ({ name, issue: f.issue, days: Math.floor((today.getTime() - Date.parse(f.added)) / day) }))
    .filter(f => f.days > maxDays)
    .sort((a, b) => b.days - a.days);
}
