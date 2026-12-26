/** The days of a log that count as happened: today and earlier, never a plan ahead (#31). */
export const datesUpTo = (logs: Record<string, unknown>, today: string): string[] =>
  Object.keys(logs).filter(d => d <= today);
