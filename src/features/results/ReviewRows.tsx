import { Button, IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { useResultsContext } from './resultsContext';
import { reviewLabel } from './resultsModel';
import { ResultsGlyph } from './ResultsGlyph';
import { strings } from './strings';

/** The weekly reviews, newest first, above the days. Nothing when there are none. */
export function ReviewRows() {
  const ids = useResultsContext(s => s.reviewIds);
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
      {hasEarlier ? (
        <Button appearance="subtle" onClick={showEarlier}>
          {strings.showEarlierReviews}
        </Button>
      ) : null}
    </>
  );
}
