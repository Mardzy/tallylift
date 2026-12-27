// What the AI coach has cost on this device (#977): an estimate in US dollars per calendar month. The totals are part
// of the coach's saved settings (useCoachStore), so they stay on the device: not in the data folder, sync or export.

export interface Spend {
  /** `YYYY-MM` → dollars. */
  months: Record<string, number>;
  /** The day counting began, `YYYY-MM-DD`, or null when nothing has been counted. */
  since: string | null;
}

const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Any saved shape (or none) to valid totals: a damaged entry is dropped. */
export function toSpend(saved: unknown): Spend {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const months = typeof s.months === 'object' && s.months !== null ? Object.entries(s.months) : [];
  return {
    months: Object.fromEntries(
      months.filter((e): e is [string, number] => /^\d{4}-\d{2}$/.test(e[0]) && isAmount(e[1])),
    ),
    since: typeof s.since === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.since) ? s.since : null,
  };
}

const two = (n: number) => String(n).padStart(2, '0');
/** `YYYY-MM` of a date, in the device's time. */
export const monthOf = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}`;

/** The totals with one more request's cost; unchanged for nothing or nonsense. */
export function withSpend(spend: Spend, usd: number, now: Date): Spend {
  if (!isAmount(usd) || usd === 0) return spend;
  const month = monthOf(now);
  return {
    months: { ...spend.months, [month]: (spend.months[month] ?? 0) + usd },
    since: spend.since ?? `${month}-${two(now.getDate())}`,
  };
}

export const totalSpend = (months: Spend['months']): number => Object.values(months).reduce((a, b) => a + b, 0);
