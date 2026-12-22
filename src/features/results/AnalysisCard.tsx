import { Body1, Card, ProgressBar } from '@fluentui/react-components';
import { SectionHeader } from '../../ui';
import { AnalysisBlocks } from './AnalysisBlocks';
import { useReviewContext } from './reviewContext';
import { analysisBlocks, busiestWeek } from './reviewModel';
import { strings } from './strings';
import { useReviewStyles } from './useReviewStyles.styles';

/** The opening of the review: the coach's analysis, then the sessions of each week as bars. */
export function AnalysisCard() {
  const analysis = useReviewContext(s => s.review?.analysis ?? []);
  const weeks = useReviewContext(s => s.review?.weeks ?? []);
  const classes = useReviewStyles();
  const most = busiestWeek(weeks);
  return (
    <Card appearance="outline">
      <section className={classes.section}>
        <SectionHeader>{strings.coachSaw}</SectionHeader>
        <AnalysisBlocks blocks={analysisBlocks(analysis)} />
      </section>
      <section className={classes.section}>
        <SectionHeader>{strings.perWeek}</SectionHeader>
        <ul className={classes.weeks}>
          {weeks.map(w => (
            <li key={w.week} className={classes.week} aria-label={strings.weekSessions(w)}>
              <Body1>{w.week}</Body1>
              <ProgressBar value={w.sessions} max={most} thickness="large" aria-hidden="true" />
              <Body1>{w.sessions}</Body1>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
