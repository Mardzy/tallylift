import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSecretStore } from './createSecretStore';
import { toSecret, type SecretKey, type SecretStore } from './secretStore';

export interface SecretState {
  /** The saved secret, or null while loading, when there is none, or when it could not be read. */
  value: string | null;
  status: 'loading' | 'ready' | 'error';
  /** Save a secret (blank removes it). Rejects with a SecretStoreError. */
  save: (value: string) => Promise<void>;
  /** Forget the secret. Rejects with a SecretStoreError. */
  clear: () => Promise<void>;
}

/**
 * One secret, read once and kept in memory by TanStack Query; the value is never in a query key or logged.
 *
 * `save` and `clear` reject with a SecretStoreError when the store fails: callers (the token and key forms, #315 and
 * #316) must catch that and tell the person, or it becomes an unhandled rejection.
 */
export function useSecret(key: SecretKey, store: SecretStore = getSecretStore()): SecretState {
  const client = useQueryClient();
  const queryKey = ['secret', key];
  const query = useQuery({ queryKey, queryFn: () => store.get(key), staleTime: Infinity, retry: false });
  const save = useMutation({
    // A first read still in flight must not land after the save and put the old value back.
    onMutate: () => client.cancelQueries({ queryKey }),
    mutationFn: (value: string) => store.set(key, value),
    onSuccess: (_done, value) => client.setQueryData(queryKey, toSecret(value)),
  });
  const clear = useMutation({
    onMutate: () => client.cancelQueries({ queryKey }),
    mutationFn: () => store.remove(key),
    onSuccess: () => client.setQueryData(queryKey, null),
  });
  return {
    value: query.data ?? null,
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    save: save.mutateAsync,
    clear: clear.mutateAsync,
  };
}
