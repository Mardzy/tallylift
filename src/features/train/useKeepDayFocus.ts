import * as React from 'react';

/** What holds the selected day's plan; when it changes, the buttons that changed it are gone. */
export interface DayShown {
  date: string;
  state: string;
  session: string | null;
  /** The logs are still being read, so what the day holds is not known yet. */
  loading?: boolean;
}

/**
 * Plan and Remove plan take away the button that was pressed, which leaves focus on the page body (#927). When the
 * same day's plan changes and nothing has focus, the first link or button of the day's panel gets it.
 */
export function useKeepDayFocus({ date, state, session, loading }: DayShown) {
  const panel = React.useRef<HTMLElement>(null);
  const before = React.useRef<{ date: string; plan: string } | null>(null);
  React.useEffect(() => {
    const was = before.current;
    const plan = `${state} ${session}`;
    before.current = loading ? null : { date, plan };
    if (!was || was.date !== date || was.plan === plan) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    panel.current?.querySelector<HTMLElement>('a[href], button:not(:disabled)')?.focus();
  }, [date, state, session, loading]);
  return panel;
}
