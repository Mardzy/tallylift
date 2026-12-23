import { ListRow } from '../../../ui';
import { slotParts } from '../splitsModel';
import { sessionStrings as strings } from '../strings';
import { useSessionContext } from './SessionContext';
import { SlotButtons } from './SlotButtons';

/** One exercise of the session: its name, its sets, RPE and notes, and its buttons. */
export function SlotRow({ n }: { n: number }) {
  const slot = useSessionContext(s => s.slots[n]?.slot);
  const names = useSessionContext(s => s.names);
  const mirrored = useSessionContext(s => s.mirrored);
  if (!slot) return null;
  const line = strings.slotLine(slotParts(slot));
  return (
    <ListRow
      title={names[slot.exercise]?.name ?? slot.exercise}
      {...(line && { secondary: line })}
      trailing={<SlotButtons n={n} />}
      mirrored={mirrored}
    />
  );
}
