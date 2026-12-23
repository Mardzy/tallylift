import { ListGroup, SectionHeader } from '../../ui';
import { SessionOrderRow } from './SessionOrderRow';
import { strings } from './strings';
import { useEditSplitContext } from './EditSplitContext';

/** The split's sessions in the order they are listed. */
export function SessionOrder() {
  const order = useEditSplitContext(s => s.order);
  if (order.length < 2) return null;
  return (
    <ListGroup header={<SectionHeader>{strings.edit.orderHeading}</SectionHeader>}>
      {order.map((name, index) => (
        <SessionOrderRow key={name} index={index} />
      ))}
    </ListGroup>
  );
}
