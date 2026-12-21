// Test helper: a window.matchMedia that answers `min-width` and `max-width` queries from a width you set.
import { vi } from 'vitest';

type Listener = (event: { matches: boolean; media: string }) => void;

export function stubMatchMedia(initialWidth: number) {
  let width = initialWidth;
  const listeners = new Map<Listener, string>();
  const matches = (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    const max = /max-width:\s*(\d+)px/.exec(query);
    return (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
  };
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matches(query);
    },
    media: query,
    addEventListener: (_type: string, fn: Listener) => listeners.set(fn, query),
    removeEventListener: (_type: string, fn: Listener) => listeners.delete(fn),
  }));
  return {
    /** Resize the "window" and tell every listener. */
    setWidth(next: number) {
      width = next;
      listeners.forEach((query, fn) => fn({ matches: matches(query), media: query }));
    },
  };
}
