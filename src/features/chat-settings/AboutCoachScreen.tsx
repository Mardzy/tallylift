import { Body1, Caption1, mergeClasses } from '@fluentui/react-components';
import { Button } from '../../ui';
import { CoachCard } from './CoachCard';
import { HowToGetKeyCard } from './HowToGetKeyCard';
import { strings } from './strings';
import { useAboutCoachState } from './useAboutCoachState';
import { useCoachCardStyles } from './useCoachCardStyles.styles';
import { useCoachScreenRootStyles, coachScreenClassNames } from './useCoachScreenStyles.styles';

/** About the AI coach, at #/more/coach/about: what it does, the key and its cost, how to get one, what it sends. */
export function AboutCoachScreen({ className }: { className?: string }) {
  const state = useAboutCoachState();
  const root = useCoachScreenRootStyles();
  const card = useCoachCardStyles();
  return (
    <div className={mergeClasses(coachScreenClassNames.root, root, className)}>
      <CoachCard title={strings.doesTitle}>
        <Body1>{strings.doesText}</Body1>
        <Caption1 className={card.secondary}>{strings.doesRule}</Caption1>
      </CoachCard>
      <CoachCard title={strings.keyTitle}>
        <Body1>{strings.keyText}</Body1>
        <Body1>
          <strong>{strings.keyNotPlan}</strong>
          {strings.keyNotPlanRest}
        </Body1>
      </CoachCard>
      <CoachCard title={strings.costTitle}>
        <Body1>{strings.costText}</Body1>
      </CoachCard>
      <CoachCard title={strings.optionalTitle}>
        <Body1>{strings.optionalText}</Body1>
      </CoachCard>
      <HowToGetKeyCard />
      <CoachCard title={strings.privacyTitle}>
        <Body1>{strings.privacyText}</Body1>
      </CoachCard>
      <Caption1 className={card.secondary}>{strings.separate}</Caption1>
      {state.showGetStarted && (
        <Button as="a" href="#/more/coach/key" appearance="primary" onClick={state.getStarted}>
          {strings.getStarted}
        </Button>
      )}
    </div>
  );
}
