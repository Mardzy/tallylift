// Reads the logs and exercise names once per data change, for screens that only show them.
import { useEffect, useState, type ReactNode } from "react";
import type { WritableStore } from "../lib/store/fs-store";
import type { ExerciseNames, Logs } from "../lib/types";

function useLogs(store: WritableStore, revision: number) {
  const [state, setState] = useState<{ logs: Logs; names: ExerciseNames } | { error: string } | null>(null);
  useEffect(() => {
    let on = true;
    Promise.all([store.defaultAthlete().then((a) => store.readLogs(a)), store.readExerciseNames()]).then(
      ([logs, names]) => on && setState({ logs, names }),
      (e: unknown) => on && setState({ error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      on = false;
    };
  }, [store, revision]);
  return state;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p style={{ margin: "18px 2px", opacity: 0.8 }}>{children}</p>;
}

export function Loaded({ store, revision, children }: { store: WritableStore; revision: number; children: (d: { logs: Logs; names: ExerciseNames }) => ReactNode }) {
  const s = useLogs(store, revision);
  if (!s) return <Empty>Loading…</Empty>;
  if ("error" in s) return <p role="alert">Couldn't read your data: {s.error}</p>;
  return <>{children(s)}</>;
}

