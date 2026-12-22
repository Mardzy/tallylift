import { DraftCard } from '../../shared/onboarding';
import { FirstHint } from './FirstHint';
import { ProfileCard } from './ProfileCard';
import { RotationCard } from './RotationCard';

/** The cards that belong to a new or running split, above the exercises (each shows only when it applies). */
export function TrainCards() {
  return (
    <>
      <FirstHint />
      <DraftCard />
      <RotationCard />
      <ProfileCard />
    </>
  );
}
