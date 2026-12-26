import { ListGroup, ListRow, SectionHeader } from '../../../ui';
import type { Release } from './changelog';
import { whatsNewStrings } from './strings';

export interface ReleaseGroupProps {
  release: Release;
  mirrored: boolean;
}

/** One release: its version and date, then each change with the heading it was filed under (New, Fixes). */
export function ReleaseGroup({ release, mirrored }: ReleaseGroupProps) {
  const label = whatsNewStrings.release({ version: release.version, date: release.date });
  return (
    <ListGroup header={<SectionHeader>{label}</SectionHeader>}>
      {release.entries.map(({ group, text }, index) => (
        // The list never reorders, and two change files can say the same thing, so the position is part of the key.
        <ListRow key={`${index}:${group}:${text}`} title={text} secondary={group} mirrored={mirrored} />
      ))}
    </ListGroup>
  );
}
