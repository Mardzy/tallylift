import { describe, expect, it } from 'vitest';
import { createQueryClient } from './queryClient';

describe('createQueryClient', () => {
  it('refetches only when told to', () => {
    const { queries } = createQueryClient().getDefaultOptions();
    expect(queries).toMatchObject({ staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false });
  });

  it('shows a failure at once', () => {
    expect(createQueryClient().getDefaultOptions().queries?.retry).toBe(false);
  });

  it('makes a new client each time', () => {
    expect(createQueryClient()).not.toBe(createQueryClient());
  });
});
