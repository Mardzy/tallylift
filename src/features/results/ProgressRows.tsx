import { IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { ResultsGlyph } from './ResultsGlyph';
import { useResultsContext } from './resultsContext';
import { strings } from './strings';

/** The way to the records and the weekly sets, above the reviews and days. Nothing before the first set. */
export function ProgressRows() {
  const logged = useResultsContext(s => s.logged);
  const picked = useResultsContext(s => s.progress);
  const mirrored = useResultsContext(s => s.mirrored);
  if (!logged) return null;
  return (
    <ListGroup header={<SectionHeader>{strings.progressHeader}</SectionHeader>}>
      <ListRow
        href="#/history/records"
        current={picked === 'records'}
        title={strings.records}
        secondary={strings.recordsSecondary}
        tile={
          <IconTile color="slate">
            <ResultsGlyph kind="records" />
          </IconTile>
        }
        mirrored={mirrored}
      />
      <ListRow
        href="#/history/volume"
        current={picked === 'volume'}
        title={strings.volume}
        secondary={strings.volumeSecondary}
        tile={
          <IconTile color="slate">
            <ResultsGlyph kind="volume" />
          </IconTile>
        }
        mirrored={mirrored}
      />
    </ListGroup>
  );
}
