import { Body1 } from '@fluentui/react-components';
import { ListDetail, TitleBar } from '../../ui';
import { formatDate } from '../../../lib/dates';
import { ResultsList } from './ResultsList';
import { useResultsContext } from './resultsContext';
import { strings } from './strings';
import { useResultsStyles } from './useResultsStyles.styles';

/**
 * Results at #/history and #/history/<day>. Under 1024 px a picked day takes the screen, with Back to Results; from
 * 1024 px the list and the day sit side by side and there is no Back.
 */
export function ResultsScreen({ className }: { className?: string }) {
  const day = useResultsContext(s => s.day);
  const back = useResultsContext(s => s.back);
  const wide = useResultsContext(s => s.wide);
  const mirrored = useResultsContext(s => s.mirrored);
  const renderDay = useResultsContext(s => s.renderDay);
  const classes = useResultsStyles({ className });
  const dayOnly = day !== null && !wide;
  const titleBar =
    dayOnly && back !== null ? (
      <TitleBar title={formatDate(day)} backHref={back} backLabel={strings.back} mirrored={mirrored} />
    ) : (
      <TitleBar title={strings.title} mirrored={mirrored} />
    );
  return (
    <main>
      {titleBar}
      <div className={classes.root}>
        <ListDetail
          list={<ResultsList />}
          detail={day === null ? <Body1 className={classes.hint}>{strings.pickDay}</Body1> : renderDay(day)}
          showDetail={day !== null}
          mirrored={mirrored}
        />
      </div>
    </main>
  );
}
