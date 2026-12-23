import { useSettingsStore } from '../../shared/settings';
import { useUpdateCheck, type UpdateCheck } from './useUpdateCheck';

export interface AboutState {
  /** Left-handed mode: the title bar and rows read from the right. */
  mirrored: boolean;
  /** The Check for updates row. */
  update: UpdateCheck;
}

export function useAboutState(): AboutState {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const update = useUpdateCheck();
  return { mirrored, update };
}
