import type * as React from 'react';
import { SettingsBody } from './SettingsBody';
import { SettingsProvider } from './SettingsContext';
import type { SettingsOptions } from './useSettingsState';

/** Settings, at #/more/settings: appearance, units and the data folder. */
export function SettingsScreen({
  back,
  sync,
  ...options
}: SettingsOptions & {
  back: string | null;
  /** The GitHub sync row while sync is connected; it replaces the folder row. */
  sync?: React.ReactNode;
}) {
  return (
    <SettingsProvider {...options}>
      <SettingsBody back={back} sync={sync} />
    </SettingsProvider>
  );
}
