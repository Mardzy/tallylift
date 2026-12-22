import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useProfileState, type ProfileOptions, type ProfileState } from './useProfileState';

const ProfileContext = createContext<ProfileState | undefined>(undefined);

/** One slice of the Profile screen's state. Throws outside the provider: that is a bug. */
export function useProfileContext<T>(selector: (state: ProfileState) => T): T {
  return useContextSelector(ProfileContext, value => {
    if (!value) throw new Error('wrap the Profile screen in <ProfileProvider>');
    return selector(value);
  });
}

export function ProfileProvider({ children, ...options }: ProfileOptions & { children: React.ReactNode }) {
  const state = useProfileState(options);
  return <ProfileContext.Provider value={state}>{children}</ProfileContext.Provider>;
}
