import { ListGroup, ListRow } from '../../ui';
import type { Entry } from './libraryFilter';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';

const secondaryOf = ({ e }: Entry, days: number) =>
  [e.kit, e.side, [e.equipment, ...(e.primaryMuscles ?? [])].filter(Boolean).join(', '), strings.loggedOn(days)]
    .filter(Boolean)
    .join(' · ');

/** The exercises that pass the search and filters, one row each. */
export function ExerciseList() {
  const shown = useLibraryContext(s => s.shown);
  const loggedDays = useLibraryContext(s => s.loggedDays);
  const mirrored = useLibraryContext(s => s.mirrored);
  const openId = useLibraryContext(s => s.id);
  return (
    <ListGroup>
      {shown.map(entry => (
        <ListRow
          key={entry.id}
          href={`#/exercises/${encodeURIComponent(entry.id)}`}
          title={entry.e.name + (entry.e.archived ? strings.archivedSuffix : '')}
          secondary={secondaryOf(entry, loggedDays[entry.id] ?? 0)}
          current={entry.id === openId}
          mirrored={mirrored}
        />
      ))}
    </ListGroup>
  );
}
