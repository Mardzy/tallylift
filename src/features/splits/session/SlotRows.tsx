import { ADD_ATTR } from './focusAfterRemove';
import { Button, EmptyState, ListGroup, SectionHeader } from '../../../ui';
import { slotKeys } from '../splitsModel';
import { sessionStrings as strings } from '../strings';
import { useSessionContext } from './SessionContext';
import { SlotRow } from './SlotRow';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

/** The session's exercises in order. Empty, it asks for the first. */
export function SlotRows() {
  const slots = useSessionContext(s => s.slots);
  const name = useSessionContext(s => s.session?.name ?? '');
  const added = useSessionContext(s => Math.max(0, (s.session?.sections.length ?? 1) - 1));
  if (!slots.length)
    return (
      <EmptyState
        title={strings.noExercisesTitle}
        text={strings.noExercisesText}
        action={
          <Button
            as="a"
            href={`#/splits/${routeSegment(name)}/slot/new-${added}`}
            appearance="primary"
            {...{ [ADD_ATTR]: '' }}
          >
            {strings.addFirstExercise}
          </Button>
        }
      />
    );
  return (
    <ListGroup header={<SectionHeader>{strings.exercises}</SectionHeader>}>
      {slotKeys(slots).map((key, n) => (
        <SlotRow key={key} n={n} />
      ))}
    </ListGroup>
  );
}
