import { Body1 } from '@fluentui/react-components';
import { externalLinkStrings, useExternalOpener } from '../../../shared/external-link';
import { useSettingsStore } from '../../../shared/settings';
import { ListGroup, ListRow, TitleBar } from '../../../ui';
import { licenceStrings } from './strings';
import { useLicencesStyles } from './useLicencesStyles.styles';

/** The generated third-party notices, in the repository: the file is the source of truth, the app only links to it. */
export const NOTICES_URL = 'https://raw.githubusercontent.com/Mardzy/tallylift/main/THIRD-PARTY-NOTICES.md';

export interface LicencesScreenProps {
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  className?: string;
}

/** The open-source licences, at #/more/about/licences: the app's own licence and a link to the full list. */
export function LicencesScreen({ back, className }: LicencesScreenProps) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const { open } = useExternalOpener(NOTICES_URL);
  const classes = useLicencesStyles({ className });
  const backProps = back === null ? {} : { backHref: back, backLabel: licenceStrings.back };
  return (
    <main>
      <TitleBar title={licenceStrings.title} mirrored={mirrored} {...backProps} />
      <div className={classes.root}>
        <Body1>{licenceStrings.intro}</Body1>
        <ListGroup>
          <ListRow
            title={licenceStrings.list}
            secondary={licenceStrings.listText}
            onClick={open}
            hint={externalLinkStrings.opensInBrowser}
            mirrored={mirrored}
          />
        </ListGroup>
      </div>
    </main>
  );
}
