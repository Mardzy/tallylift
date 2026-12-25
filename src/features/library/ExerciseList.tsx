import { Button, ListGroup, ListRow } from '../../ui';
import type { Entry } from './libraryFilter';
import { useLibraryContext } from './libraryContext';
import { useRevealCurrent } from './useRevealCurrent';
import { strings } from './strings';
import { routeSegment } from '../../shared/route-segment/routeSegment';

const secondaryOf = ({ e }: Entry, days: number) =>
  [e.kit, e.side, [e.equipment, ...(e.primaryMuscles ?? [])].filter(Boolean).join(', '), strings.loggedOn(days)]
    .filter(Boolean)
    .join(' · ');

/** The exercises that pass the search and filters, one row each. */
export function ExerciseList() {
  const visible = useLibraryContext(s => s.visible);
  const left = useLibraryContext(s => s.shown.length - s.visible.length);
  const showMore = useLibraryContext(s => s.showMore);
  const loggedDays = useLibraryContext(s => s.loggedDays);
  const mirrored = useLibraryContext(s => s.mirrored);
  const openId = useLibraryContext(s => s.id);
  const listRef = useRevealCurrent<HTMLDivElement>(openId, visible.length);
  return (
    <>
      <div ref={listRef}>
        <ListGroup>
          {visible.map(entry => (
            <ListRow
              key={entry.id}
              href={`#/exercises/${routeSegment(entry.id)}`}
              title={entry.e.name + (entry.e.archived ? strings.archivedSuffix : '')}
              secondary={secondaryOf(entry, loggedDays[entry.id] ?? 0)}
              current={entry.id === openId}
              mirrored={mirrored}
            />
          ))}
        </ListGroup>
      </div>
      {left > 0 && <Button onClick={showMore}>{strings.showMore({ left })}</Button>}
    </>
  );
}
