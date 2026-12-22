import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { SessionEditorState } from './useSessionEditorState';

const SessionEditorContext = createContext<SessionEditorState | undefined>(undefined);

export const SessionEditorProvider = SessionEditorContext.Provider;

/** One slice of the session editor's state. Throws outside its provider: that is a bug. */
export function useSessionEditorContext<T>(selector: (value: SessionEditorState) => T): T {
  return useContextSelector(SessionEditorContext, value => {
    if (!value) throw new Error('wrap the editor in <SessionEditorProvider>');
    return selector(value);
  });
}
