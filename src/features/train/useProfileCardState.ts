import * as React from 'react';
import { parseProfile } from '../../../lib/profile';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useOnboardingStore } from '../../shared/onboarding';

/** Whether to offer the optional profile card: after the first set, while the profile is empty and not dismissed. */
export function useProfileCardState(store: WritableStore, revision: number) {
  const firstRun = useOnboardingStore(s => s.firstRun);
  const firstSetDone = useOnboardingStore(s => s.firstSetDone);
  const off = useOnboardingStore(s => s.profileCardOff);
  const [empty, setEmpty] = React.useState(false);
  React.useEffect(() => {
    let on = true;
    void (async () => {
      const p = parseProfile(await store.readProfileMd(await store.defaultAthlete()));
      if (on) setEmpty(!p.birthDate && !p.age && !p.heightCm && !p.weights.length);
    })().catch(() => undefined);
    return () => {
      on = false;
    };
  }, [store, revision]);
  const show = Boolean(firstRun) && firstSetDone && !off && empty;
  const dismiss = () => useOnboardingStore.setState({ profileCardOff: true });
  return { show, dismiss };
}
