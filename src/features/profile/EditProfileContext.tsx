import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useEditProfileState, type EditProfileOptions, type EditProfileState } from './useEditProfileState';

const EditProfileContext = createContext<EditProfileState | undefined>(undefined);

/** One slice of the Edit profile form's state. Throws outside the provider: that is a bug. */
export function useEditProfileContext<T>(selector: (state: EditProfileState) => T): T {
  return useContextSelector(EditProfileContext, value => {
    if (!value) throw new Error('wrap the Edit profile screen in <EditProfileProvider>');
    return selector(value);
  });
}

export function EditProfileProvider({ children, ...options }: EditProfileOptions & { children: React.ReactNode }) {
  const state = useEditProfileState(options);
  return <EditProfileContext.Provider value={state}>{children}</EditProfileContext.Provider>;
}
