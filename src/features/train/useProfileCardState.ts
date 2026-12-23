import { useQuery } from '@tanstack/react-query';
import { parseProfile } from '../../../lib/profile';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useOnboardingStore } from '../../shared/onboarding';

/** Whether to offer the optional profile card: after the first set, while the profile is empty and not dismissed. */
export function useProfileCardState(store: WritableStore) {
  const firstRun = useOnboardingStore(s => s.firstRun);
  const firstSetDone = useOnboardingStore(s => s.firstSetDone);
  const off = useOnboardingStore(s => s.profileCardOff);
  const { data: empty = false } = useQuery({
    queryKey: dataKeys.profileCard(),
    queryFn: async () => {
      const p = parseProfile(await store.readProfileMd(await store.defaultAthlete()));
      return !p.birthDate && !p.age && !p.heightCm && !p.weights.length;
    },
  });
  const show = Boolean(firstRun) && firstSetDone && !off && empty;
  const dismiss = () => useOnboardingStore.setState({ profileCardOff: true });
  return { show, dismiss };
}
