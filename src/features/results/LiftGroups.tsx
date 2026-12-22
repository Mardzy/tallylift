import { Caption1 } from '@fluentui/react-components';
import { SectionHeader } from '../../ui';
import { LiftGroup } from './LiftGroup';
import { useReviewContext } from './reviewContext';
import { groupLifts } from './reviewModel';
import { strings } from './strings';
import { useReviewStyles } from './useReviewStyles.styles';

/** Every exercise done in the period, in a group for the session it was last done in. */
export function LiftGroups() {
  const lifts = useReviewContext(s => s.review?.lifts ?? []);
  const mirrored = useReviewContext(s => s.mirrored);
  const classes = useReviewStyles();
  return (
    <section className={classes.section} aria-label={strings.lifts}>
      <SectionHeader>{strings.lifts}</SectionHeader>
      {groupLifts(lifts).map(group => (
        <LiftGroup key={group.session} group={group} mirrored={mirrored} />
      ))}
      <Caption1 className={classes.footnote}>{strings.liftsFootnote}</Caption1>
    </section>
  );
}
