import type * as React from 'react';
import { Body1 } from '@fluentui/react-components';
import { EmptyState, ListDetail, TitleBar } from '../../ui';
import { formatDate, isIsoDate } from '../../../lib/dates';
import { ResultsList } from './ResultsList';
import { reviewLabel } from './resultsModel';
import { useResultsContext } from './resultsContext';
import { strings } from './strings';
import { useResultsStyles } from './useResultsStyles.styles';

/**
 * Results at #/history, #/history/<day>, #/history/review/<id>, #/history/records and #/history/volume. Under
 * 1024 px what is picked takes the screen, with Back to Results; from 1024 px the list and the pick sit side by side and there is no Back.
 */
export function ResultsScreen({ className }: { className?: string }) {
  const day = useResultsContext(s => s.day);
  const back = useResultsContext(s => s.back);
  const wide = useResultsContext(s => s.wide);
  const mirrored = useResultsContext(s => s.mirrored);
  const review = useResultsContext(s => s.review);
  const renderDay = useResultsContext(s => s.renderDay);
  const renderReview = useResultsContext(s => s.renderReview);
  const progress = useResultsContext(s => s.progress);
  const renderProgress = useResultsContext(s => s.renderProgress);
  const classes = useResultsStyles({ className });
  const badDay = day !== null && !isIsoDate(day);
  const picked = day ?? review ?? progress;
  const pickedOnly = picked !== null && !wide;
  const pickedTitle = () => {
    if (progress !== null) return progress === 'volume' ? strings.volumeTitle : strings.records;
    if (day === null) return reviewLabel(review ?? '');
    return badDay ? strings.badDayTitle : formatDate(day);
  };
  const titleBar =
    pickedOnly && back !== null ? (
      <TitleBar title={pickedTitle()} backHref={back} backLabel={strings.back} mirrored={mirrored} />
    ) : (
      <TitleBar title={strings.title} mirrored={mirrored} />
    );
  let detail: React.ReactNode = <Body1 className={classes.hint}>{strings.pickDay}</Body1>;
  if (progress !== null && renderProgress) detail = renderProgress(progress);
  else if (review !== null && renderReview) detail = renderReview(review);
  else if (badDay) detail = <EmptyState title={strings.badDayTitle} text={strings.badDayText} />;
  else if (day !== null) detail = renderDay(day);
  return (
    <main>
      {titleBar}
      <div className={classes.root}>
        <ListDetail list={<ResultsList />} detail={detail} showDetail={picked !== null} mirrored={mirrored} />
      </div>
    </main>
  );
}
