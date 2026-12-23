import { ListGroup, SectionHeader } from '../../../ui';
import { MissingRow } from './MissingRow';
import type { MissingNotice } from './types';
import { licenceStrings } from './strings';

/** Packages that carry no licence file, listed with their declared licence and a link to the project. */
export function WithoutFileGroup({ packages, mirrored }: { packages: readonly MissingNotice[]; mirrored: boolean }) {
  if (packages.length === 0) return null;
  return (
    <section aria-label={licenceStrings.withoutFile}>
      <ListGroup header={<SectionHeader>{licenceStrings.withoutFile}</SectionHeader>}>
        {packages.map(pkg => (
          <MissingRow key={pkg.name} pkg={pkg} mirrored={mirrored} />
        ))}
      </ListGroup>
    </section>
  );
}
