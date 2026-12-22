import { ListGroup, SectionHeader } from '../../ui';
import { SlotEditor } from './SlotEditor';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';

/** The session's exercises in order, one editor each. */
export function SlotList() {
  const slots = useSessionEditorContext(s => s.session.slots);
  if (!slots.length) return null;
  return (
    <ListGroup header={<SectionHeader>{strings.slotsHeading}</SectionHeader>}>
      {slots.map((slot, index) => (
        <SlotEditor key={`${slot.exercise}-${index}`} index={index} />
      ))}
    </ListGroup>
  );
}
