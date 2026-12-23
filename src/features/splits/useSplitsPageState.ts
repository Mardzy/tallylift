import { useSettingsStore } from '../../shared/settings';
import { breakpointLarge, useMediaQuery } from '../../ui';

/** What the Splits route needs to choose between one screen and two side by side. */
export function useSplitsPageState() {
  return {
    wide: useMediaQuery(`(min-width: ${breakpointLarge})`),
    mirrored: useSettingsStore(s => s.leftHanded),
  };
}
