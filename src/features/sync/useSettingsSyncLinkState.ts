import { useSettingsStore } from '../../shared/settings';
import { setUpdateState, useUpdateStore } from '../../shared/updates';

export interface SettingsSyncLinkState {
  /** Left-handed mode: the rows read from the right. */
  mirrored: boolean;
  /** Look for a new release after a sync. */
  checkOnSync: boolean;
  /** A Switch's onChange. */
  setCheckOnSync: (event: unknown, data: { checked: boolean }) => void;
}

/** The rows Settings shows while sync is connected: left-handed mode and the update-check switch. */
export function useSettingsSyncLinkState(): SettingsSyncLinkState {
  return {
    mirrored: useSettingsStore(s => s.leftHanded),
    checkOnSync: useUpdateStore(s => s.checkOnSync),
    setCheckOnSync: (_, data) =>
      // Off also forgets a release found earlier: the row should not outlive the choice.
      setUpdateState(data.checked ? { checkOnSync: true } : { checkOnSync: false, available: null }),
  };
}
