import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserSecretStore } from './browserSecretStore';
import { SecretStoreError, type SecretStore } from './secretStore';
import { useSecret } from './useSecret';

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

afterEach(() => {
  cleanup();
  client.clear();
  localStorage.clear();
});

describe('useSecret', () => {
  it('loads the saved secret', async () => {
    const store = createBrowserSecretStore();
    await store.set('githubToken', 'ghp_one');
    const { result } = renderHook(() => useSecret('githubToken', store), { wrapper });
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.value).toBe('ghp_one');
  });

  it('shows a saved secret at once and forgets it on clear', async () => {
    const store = createBrowserSecretStore();
    const { result } = renderHook(() => useSecret('anthropicKey', store), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.value).toBeNull();
    await act(() => result.current.save('sk-two'));
    await waitFor(() => expect(result.current.value).toBe('sk-two'));
    expect(await store.get('anthropicKey')).toBe('sk-two');
    await act(() => result.current.clear());
    await waitFor(() => expect(result.current.value).toBeNull());
    expect(await store.get('anthropicKey')).toBeNull();
  });

  it('reports a read failure as an error status, without the value', async () => {
    const failing: SecretStore = {
      get: vi.fn().mockRejectedValue(new SecretStoreError('get', 'githubToken')),
      set: vi.fn(),
      remove: vi.fn(),
    };
    const { result } = renderHook(() => useSecret('githubToken', failing), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.value).toBeNull();
  });
});

describe('useSecret races', () => {
  it('keeps a value saved while the first read is still in flight', async () => {
    let finishRead: (value: string | null) => void = () => undefined;
    const slow: SecretStore = {
      get: () => new Promise(resolve => (finishRead = resolve)),
      set: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
    };
    const { result } = renderHook(() => useSecret('githubToken', slow), { wrapper });
    await act(() => result.current.save('ghp_new'));
    await act(async () => finishRead('ghp_old'));
    await waitFor(() => expect(result.current.value).toBe('ghp_new'));
  });
});
