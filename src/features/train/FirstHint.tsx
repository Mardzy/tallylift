import { Body1 } from '@fluentui/react-components';
import { useOnboardingStore } from '../../shared/onboarding';
import { strings } from './strings';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** A line of help on the first session, until its first set is logged. */
export function FirstHint() {
  const c = useTrainHomeStyles();
  const firstRun = useOnboardingStore(s => s.firstRun);
  const firstSetDone = useOnboardingStore(s => s.firstSetDone);
  if (firstRun !== 'wizard' || firstSetDone) return null;
  return (
    <Body1 as="p" role="note" aria-label={strings.firstHint} className={c.hint}>
      {strings.firstHintText}
    </Body1>
  );
}
