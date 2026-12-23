import { Caption1 } from '@fluentui/react-components';
import { CoachCard } from './CoachCard';
import { ExternalLink } from '../../shared/external-link';
import { links } from './links';
import { strings } from './strings';
import { useCoachCardStyles } from './useCoachCardStyles.styles';

const STEPS = [
  { n: 0, href: links.console },
  { n: 1, href: links.credits },
  { n: 2, href: links.keys },
] as const;

/** The three steps to a key, and where to set a spend limit and top up. */
export function HowToGetKeyCard() {
  const classes = useCoachCardStyles();
  return (
    <CoachCard title={strings.getKeyTitle}>
      <ol className={classes.steps}>
        {STEPS.map(step => (
          <li key={step.n}>
            {strings.getKeyStep(step.n).before}
            <ExternalLink href={step.href}>{strings.getKeyStep(step.n).link}</ExternalLink>
            {strings.getKeyStep(step.n).after}
          </li>
        ))}
      </ol>
      <Caption1 className={classes.secondary}>
        {strings.limitPre}
        <ExternalLink href={links.limit}>{strings.limit}</ExternalLink>
        {strings.limitMid}
        <ExternalLink href={links.credits}>{strings.topUp}</ExternalLink>
        {strings.limitPost}
      </Caption1>
    </CoachCard>
  );
}
