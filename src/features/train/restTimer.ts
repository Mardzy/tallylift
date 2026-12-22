// The rest timer (docs/design/flows/train.md#rest-timer): counts up from a logged set, in memory, never saved.
import * as React from 'react';

const TICK_MS = 1000;

/** 84 -> "1:24". */
export function formatRest(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export interface RestTimer {
  /** Seconds since the last logged set; null when no rest is running. */
  seconds: number | null;
  /** Start again from 0:00. */
  start: () => void;
  stop: () => void;
}

/** `resetKey`: when it changes (another day), the rest stops. */
export function useRestTimer(resetKey?: string | null): RestTimer {
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [now, setNow] = React.useState(0);
  const [key, setKey] = React.useState(resetKey);
  if (key !== resetKey) {
    setKey(resetKey);
    setStartedAt(null);
  }

  React.useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [startedAt]);

  const start = React.useCallback(() => {
    const t = Date.now();
    setStartedAt(t);
    setNow(t);
  }, []);
  const stop = React.useCallback(() => setStartedAt(null), []);
  const seconds = startedAt === null ? null : Math.max(0, Math.floor((now - startedAt) / TICK_MS));
  return { seconds, start, stop };
}
