import { useSettingsStore } from '../../shared/settings';

export interface AboutState {
  /** Left-handed mode: the title bar and rows read from the right. */
  mirrored: boolean;
}

export function useAboutState(): AboutState {
  return { mirrored: useSettingsStore(s => s.leftHanded) };
}
