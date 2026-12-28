import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { Button, EmptyState, SkeletonRows } from '../../ui';
import { EarlierControl } from './EarlierControl';
import { MONTHS_PER_PAGE } from './resultsModel';
import { MonthRows } from './MonthRows';
import { ProgressRows } from './ProgressRows';
import { ReviewRows } from './ReviewRows';
import { useResultsContext } from './resultsContext';
import { strings } from './strings';
import { useResultsStyles } from './useResultsStyles.styles';

const SKELETON_ROWS = 6;

/** The list pane: loading rows, an error, the empty state, or the reviews and the days by month. */
export function ResultsList() {
  const loading = useResultsContext(s => s.loading);
  const error = useResultsContext(s => s.error);
  const empty = useResultsContext(s => s.empty);
  const months = useResultsContext(s => s.months);
  const monthTotal = useResultsContext(s => s.monthTotal);
  const hasEarlier = useResultsContext(s => s.hasEarlier);
  const showEarlier = useResultsContext(s => s.showEarlier);
  const classes = useResultsStyles({});
  if (error !== null) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{strings.error(error)}</MessageBarBody>
      </MessageBar>
    );
  }
  if (loading) return <SkeletonRows count={SKELETON_ROWS} label={strings.loading} />;
  if (empty) {
    return (
      <EmptyState
        title={strings.emptyTitle}
        text={strings.emptyText}
        action={
          <Button as="a" href="#/today" appearance="primary">
            {strings.emptyAction}
          </Button>
        }
      />
    );
  }
  return (
    <div className={classes.list}>
      <ProgressRows />
      <ReviewRows />
      {months.map(group => (
        <MonthRows key={group.key} group={group} />
      ))}
      {monthTotal > MONTHS_PER_PAGE ? (
        <EarlierControl
          status={strings.monthsShown({ shown: months.length, all: monthTotal })}
          label={strings.showEarlier}
          hasMore={hasEarlier}
          onPress={showEarlier}
        />
      ) : null}
    </div>
  );
}
