import { ListGroup, ListRow, SectionHeader } from '../../../ui';
import type { Notice } from './types';
import { LicenceText } from './LicenceText';
import { licenceStrings } from './strings';

export interface LicenceGroupProps {
  notice: Notice;
  mirrored: boolean;
}

/** One licence text and the packages that use it. */
export function LicenceGroup({ notice, mirrored }: LicenceGroupProps) {
  const header = licenceStrings.groupHeader({ licence: notice.licence, count: notice.packages.length });
  return (
    <section aria-label={header}>
      <ListGroup header={<SectionHeader>{header}</SectionHeader>}>
        <ListRow
          title={licenceStrings.packages}
          secondary={notice.packages.map(p => licenceStrings.packageName(p)).join(', ')}
          mirrored={mirrored}
        />
        <LicenceText text={notice.text} />
      </ListGroup>
    </section>
  );
}
