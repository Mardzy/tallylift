import { useQuery } from '@tanstack/react-query';
import { recordUpdateResult } from '../../shared/updates';
import { APP_VERSION } from '../../shared/version';
import { checkForUpdate, UpdateCheckError, type UpdateErrorCode, type UpdateResult } from '../../../lib/releases';

export interface UpdateCheck {
  /** Look up the newest release. Ignored while a check is already running. */
  check: () => void;
  checking: boolean;
  /** The last answer, or null before the first check or after a failure. */
  result: UpdateResult | null;
  /** Why the last check failed, or null. */
  error: UpdateErrorCode | null;
}

/** The Check for updates row's state. Runs only when asked: no polling, no background fetch. */
export function useUpdateCheck(): UpdateCheck {
  const query = useQuery({
    queryKey: ['update-check'],
    queryFn: () =>
      checkForUpdate(APP_VERSION).then(result => {
        recordUpdateResult(result);
        return result;
      }),
    enabled: false,
    retry: false,
    gcTime: 0,
  });
  const failure = query.isError ? (query.error instanceof UpdateCheckError ? query.error.code : 'failed') : null;
  return {
    check: () => {
      if (!query.isFetching) void query.refetch();
    },
    checking: query.isFetching,
    result: query.isFetching || failure ? null : (query.data ?? null),
    error: query.isFetching ? null : failure,
  };
}
