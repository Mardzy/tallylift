import { useSettingsStore } from '../../shared/settings';

/** Left-handed mode, for the one row Settings shows while sync is connected. */
export function useSettingsSyncLinkState(): { mirrored: boolean } {
  return { mirrored: useSettingsStore(s => s.leftHanded) };
}
