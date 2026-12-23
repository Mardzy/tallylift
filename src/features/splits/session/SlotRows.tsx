import { Button, EmptyState, ListGroup, SectionHeader } from '../../../ui';
import { sessionStrings as strings } from '../strings';
import { useSessionContext } from './SessionContext';
import { SlotRow } from './SlotRow';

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
          <Button as="a" href={`#/splits/${encodeURIComponent(name)}/slot/new-${added}`} appearance="primary">
            {strings.addFirstExercise}
          </Button>
        }
      />
    );
  return (
    <ListGroup header={<SectionHeader>{strings.exercises}</SectionHeader>}>
      {slots.map((_, n) => (
        <SlotRow key={n} n={n} />
      ))}
    </ListGroup>
  );
}
