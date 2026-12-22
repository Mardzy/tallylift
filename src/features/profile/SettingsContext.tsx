import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSettingsState, type SettingsOptions, type SettingsState } from './useSettingsState';

const SettingsContext = createContext<SettingsState | undefined>(undefined);

/** One slice of the Settings screen's state. Throws outside the provider: that is a bug. */
export function useSettingsContext<T>(selector: (state: SettingsState) => T): T {
  return useContextSelector(SettingsContext, value => {
    if (!value) throw new Error('wrap the Settings screen in <SettingsProvider>');
    return selector(value);
  });
}

export function SettingsProvider({ children, ...options }: SettingsOptions & { children: React.ReactNode }) {
  const state = useSettingsState(options);
  return <SettingsContext.Provider value={state}>{children}</SettingsContext.Provider>;
}
