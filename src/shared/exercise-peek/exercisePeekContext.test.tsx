import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExercisePeekProvider, useExercisePeek } from './exercisePeekContext';

afterEach(cleanup);

describe('useExercisePeek', () => {
  it('opens through the provider, without moving the address', () => {
    const open = vi.fn();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ExercisePeekProvider value={{ open }}>{children}</ExercisePeekProvider>
    );
    location.hash = '#/today';
    const { result } = renderHook(() => useExercisePeek(), { wrapper });
    act(() => result.current.open('Cable Curl'));
    expect(open).toHaveBeenCalledWith('Cable Curl');
    expect(location.hash).toBe('#/today');
  });

  it('falls back to the exercise page when nothing provides it', () => {
    const { result } = renderHook(() => useExercisePeek());
    act(() => result.current.open('Cable Curl'));
    expect(location.hash).toBe('#/exercises/Cable%20Curl');
  });
});
