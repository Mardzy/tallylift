import { waitFor } from '@testing-library/react';
import { expect } from 'vitest';

/** For tests: how many layers of history the open overlays hold right now. The page itself is 0. */
export const layers = (): number => {
  const state: unknown = history.state;
  const value = state && typeof state === 'object' ? (state as Record<string, unknown>).tallyliftOverlay : undefined;
  return typeof value === 'number' ? value : 0;
};

/** For tests: resolves once the overlays hold exactly `count` layers; closing is asynchronous. */
export const layersAre = (count: number) => waitFor(() => expect(layers()).toBe(count));
