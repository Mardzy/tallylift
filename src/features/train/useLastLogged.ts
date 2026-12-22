// The set that Undo takes back: the last one logged on this screen, for the day shown (#199).
import * as React from 'react';

export interface LoggedSet {
  exercise: string;
  index: number;
  load: string;
  reps: string;
}

type Remembered = (LoggedSet & { date: string }) | null;

export function useLastLogged(date: string | null) {
  const [logged, setLogged] = React.useState<Remembered>(null);
  // Undo is handed to a toast before the set exists, so it reads the latest from a ref, not from its own render.
  const latest = React.useRef<Remembered>(null);
  const remember = (value: Remembered) => {
    latest.current = value;
    setLogged(value);
  };
  return {
    // A new day has no sets to undo.
    lastLogged: logged?.date === date ? logged : null,
    current: () => (latest.current?.date === date ? latest.current : null),
    remember,
  };
}
