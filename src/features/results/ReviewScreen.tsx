import { Body1, Badge, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { SkeletonRows } from '../../ui';
import { AnalysisCard } from './AnalysisCard';
import { LiftGroups } from './LiftGroups';
import { ProposalList } from './ProposalList';
import { StatsReport } from './StatsReport';
import { useReviewContext } from './reviewContext';
import { strings } from './strings';
import { useReviewStyles } from './useReviewStyles.styles';

const SKELETON_ROWS = 4;

/** One review, read-only: what the coach saw, the lifts, the proposals and their decisions, the full stats report. */
export function ReviewScreen() {
  const id = useReviewContext(s => s.id);
  const loading = useReviewContext(s => s.loading);
  const error = useReviewContext(s => s.error);
  const missing = useReviewContext(s => s.missing);
  const review = useReviewContext(s => s.review);
  const sessions = useReviewContext(s => s.sessions);
  const classes = useReviewStyles();
  if (loading) return <SkeletonRows count={SKELETON_ROWS} label={strings.reviewLoading} />;
  if (missing || error !== null || !review) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>
          {missing || error === null ? strings.reviewMissing({ id }) : strings.reviewFailed({ id, message: error })}
        </MessageBarBody>
      </MessageBar>
    );
  }
  return (
    <article className={classes.root} aria-label={review.title}>
      <div className={classes.head}>
        <Body1>{review.period}</Body1>
        <div className={classes.chips}>
          {review.mock && (
            <Badge appearance="tint" color="warning">
              {strings.dryRun}
            </Badge>
          )}
          <Badge appearance="tint" color="informative">
            {strings.sessionsChip({ count: sessions })}
          </Badge>
          <Badge appearance="tint" color="informative">
            {strings.exercisesChip({ count: review.lifts.length })}
          </Badge>
        </div>
      </div>
      <AnalysisCard />
      <LiftGroups />
      <ProposalList />
      <StatsReport />
    </article>
  );
}
