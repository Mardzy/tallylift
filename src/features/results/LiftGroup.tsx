import type { LiftGroup as Group } from './reviewModel';
import { ListGroup, SectionHeader } from '../../ui';
import { LiftRow } from './LiftRow';

/** One session's exercises under its name. */
export function LiftGroup({ group, mirrored }: { group: Group; mirrored: boolean }) {
  return (
    <ListGroup header={<SectionHeader level={3}>{group.session}</SectionHeader>}>
      {group.lifts.map(lift => (
        <LiftRow key={lift.id} lift={lift} mirrored={mirrored} />
      ))}
    </ListGroup>
  );
}
