import { IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { useResultsContext } from './resultsContext';
import { REVIEWS_PER_PAGE, reviewLabel } from './resultsModel';
import { EarlierControl } from './EarlierControl';
import { ResultsGlyph } from './ResultsGlyph';
import { strings } from './strings';

/** The weekly reviews, newest first, above the days. Nothing when there are none. */
export function ReviewRows() {
  const ids = useResultsContext(s => s.reviewIds);
  const total = useResultsContext(s => s.reviewTotal);
  const hasEarlier = useResultsContext(s => s.hasEarlierReviews);
  const showEarlier = useResultsContext(s => s.showEarlierReviews);
  const mirrored = useResultsContext(s => s.mirrored);
  if (ids.length === 0) return null;
  return (
    <>
      <ListGroup header={<SectionHeader>{strings.reviewsHeader}</SectionHeader>}>
        {ids.map(id => (
          <ListRow
            key={id}
            href={`#/history/review/${encodeURIComponent(id)}`}
            title={reviewLabel(id)}
            secondary={strings.reviewSecondary}
            tile={
              <IconTile color="slate">
                <ResultsGlyph kind="review" />
              </IconTile>
            }
            mirrored={mirrored}
          />
        ))}
      </ListGroup>
      {total > REVIEWS_PER_PAGE ? (
        <EarlierControl
          status={strings.reviewsShown({ shown: ids.length, all: total })}
          label={strings.showEarlierReviews}
          hasMore={hasEarlier}
          onPress={showEarlier}
        />
      ) : null}
    </>
  );
}
