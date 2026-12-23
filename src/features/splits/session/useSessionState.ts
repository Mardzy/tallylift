import * as React from 'react';
import type { WritableStore } from '../../../../lib/store/fs-store';
import { useSettingsStore } from '../../../shared/settings';
import { flatSlots } from '../splitsModel';
import { sessionStrings as strings } from '../strings';
import { useSplitsQuery } from '../useSplitsState';
import { useSessionActionsState } from './useSessionActionsState';

export interface SessionOptions {
  store: WritableStore;
  /** The session's name, from the address. */
  name: string;
  /** Call after a write, so the screens that read by revision read again. */
  onChanged: () => void;
}

/** The session screen: the session, its exercises in order, the question before Delete, and what each action did. */
export function useSessionState({ store, name, onChanged }: SessionOptions) {
  const query = useSplitsQuery(store);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const [asking, setAsking] = React.useState(false);
  const data = query.data;
  const session = data?.program.sessions.find(s => s.name === name);
  const closeAsk = React.useCallback(() => setAsking(false), []);
  const actions = useSessionActionsState(store, data, session, onChanged, closeAsk);
  return {
    status: query.isError
      ? ('failed' as const)
      : !data
        ? ('loading' as const)
        : session
          ? ('ready' as const)
          : ('missing' as const),
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    session,
    names: data?.names ?? {},
    slots: session ? flatSlots(session) : [],
    asking,
    mirrored,
    askDelete: React.useCallback(() => setAsking(true), []),
    cancelDelete: closeAsk,
    ...actions,
  };
}

export type SessionState = ReturnType<typeof useSessionState>;
