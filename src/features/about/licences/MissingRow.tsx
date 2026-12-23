import { externalLinkStrings, useExternalOpener } from '../../../shared/external-link';
import { ListRow } from '../../../ui';
import type { MissingNotice } from './types';
import { licenceStrings } from './strings';

/** A package with no licence file: its declared licence, and a link to its project page. */
export function MissingRow({ pkg, mirrored }: { pkg: MissingNotice; mirrored: boolean }) {
  const { open } = useExternalOpener(pkg.homepage);
  return (
    <ListRow
      title={licenceStrings.packageName({ name: pkg.name, version: pkg.version })}
      secondary={licenceStrings.withoutFileText({ licence: pkg.licence })}
      onClick={open}
      hint={externalLinkStrings.opensInBrowser}
      mirrored={mirrored}
    />
  );
}
