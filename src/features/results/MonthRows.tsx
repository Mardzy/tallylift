import { Button, IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import type { MonthGroup } from './resultsModel';
import { ResultsGlyph } from './ResultsGlyph';
import { useResultsContext } from './resultsContext';
import { strings } from './strings';

/** One month: its header and a row for each logged day. A day with no sets says Not done (Planned from today on) and offers Log it now. */
export function MonthRows({ group }: { group: MonthGroup }) {
  const mirrored = useResultsContext(s => s.mirrored);
  const picked = useResultsContext(s => s.day);
  return (
    <ListGroup header={<SectionHeader>{group.label}</SectionHeader>}>
      {group.days.map(d => {
        const href = `#/history/${d.day}`;
        const tile = (
          <IconTile color={d.tile}>
            <ResultsGlyph kind="session" />
          </IconTile>
        );
        return d.sets > 0 ? (
          <ListRow
            key={d.day}
            href={href}
            current={picked === d.day}
            title={d.session}
            secondary={strings.daySecondary({ date: d.date, sets: d.sets })}
            tile={tile}
            mirrored={mirrored}
          />
        ) : (
          <ListRow
            key={d.day}
            title={d.session}
            secondary={d.upcoming ? strings.planned({ date: d.date }) : strings.notDone({ date: d.date })}
            tile={tile}
            mirrored={mirrored}
            trailing={
              <Button as="a" href={href} aria-label={strings.logItNowFor({ session: d.session, date: d.date })}>
                {strings.logItNow}
              </Button>
            }
          />
        );
      })}
    </ListGroup>
  );
}
