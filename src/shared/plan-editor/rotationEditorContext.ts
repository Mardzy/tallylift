import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { RotationEditorState } from './useRotationEditorState';

const RotationEditorContext = createContext<RotationEditorState | undefined>(undefined);

export const RotationEditorProvider = RotationEditorContext.Provider;

/** One slice of the rotation editor's state. Throws outside its provider: that is a bug. */
export function useRotationEditorContext<T>(selector: (value: RotationEditorState) => T): T {
  return useContextSelector(RotationEditorContext, value => {
    if (!value) throw new Error('wrap the editor in <RotationEditorProvider>');
    return selector(value);
  });
}
