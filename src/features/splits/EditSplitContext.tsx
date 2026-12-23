import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useEditSplitState, type EditSplitOptions, type EditSplitState } from './useEditSplitState';

const EditSplitContext = createContext<EditSplitState | undefined>(undefined);

/** One slice of the Edit split form's state. Throws outside the provider: that is a bug. */
export function useEditSplitContext<T>(selector: (state: EditSplitState) => T): T {
  return useContextSelector(EditSplitContext, value => {
    if (!value) throw new Error('wrap the Edit split screen in <EditSplitProvider>');
    return selector(value);
  });
}

export function EditSplitProvider({ children, ...options }: EditSplitOptions & { children: React.ReactNode }) {
  const state = useEditSplitState(options);
  return <EditSplitContext.Provider value={state}>{children}</EditSplitContext.Provider>;
}
