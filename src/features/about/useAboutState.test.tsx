import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { setSettings } from '../../shared/settings';
import { useAboutState } from './useAboutState';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

describe('useAboutState', () => {
  it('mirrors in left-handed mode', () => {
    const { result } = renderHook(() => useAboutState(), { wrapper });
    expect(result.current.mirrored).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.mirrored).toBe(true);
  });
});
