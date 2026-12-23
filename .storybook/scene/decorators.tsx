import { useEffect, useRef, useState } from 'react';
import { freezeClock } from './clock';
import { seedSampleData } from './seed';

/** Run `setup` once, during the first render of this story, before any child mounts; `key` remounts it per story. */
export function useOnce(setup: () => void) {
  useState(setup);
}

export function SampleData({ children }: { children: React.ReactNode }) {
  useOnce(seedSampleData);
  return <>{children}</>;
}

export function FrozenClock({ children }: { children: React.ReactNode }) {
  // Frozen in the first render, before any child reads the time, and again after StrictMode's unmount and remount.
  const undo = useRef<(() => void) | undefined>(undefined);
  useOnce(() => {
    undo.current ??= freezeClock();
  });
  useEffect(() => {
    undo.current ??= freezeClock();
    return () => {
      undo.current?.();
      undo.current = undefined;
    };
  }, []);
  return <>{children}</>;
}
