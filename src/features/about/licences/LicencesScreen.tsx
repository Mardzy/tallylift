import { Body1 } from '@fluentui/react-components';
import { TitleBar } from '../../../ui';
import { useSettingsStore } from '../../../shared/settings';
import { LicenceGroup } from './LicenceGroup';
import { notices as bundled } from './notices';
import { licenceStrings } from './strings';
import { useLicencesStyles } from './useLicencesStyles.styles';
import { WithoutFileGroup } from './WithoutFileGroup';
import type { Notices } from './types';

export interface LicencesScreenProps {
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  /** The notices to show; the generated ones by default. */
  notices?: Notices;
  className?: string;
}

/** The open-source licences, at #/more/about/licences. Works offline: the notices are built into the app. */
export function LicencesScreen({ back, notices = bundled, className }: LicencesScreenProps) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const classes = useLicencesStyles({ className });
  const backProps = back === null ? {} : { backHref: back, backLabel: licenceStrings.back };
  return (
    <main>
      <TitleBar title={licenceStrings.title} mirrored={mirrored} {...backProps} />
      <div className={classes.root}>
        <Body1>{licenceStrings.intro}</Body1>
        {notices.notices.map(notice => (
          <LicenceGroup key={notice.text} notice={notice} mirrored={mirrored} />
        ))}
        <WithoutFileGroup packages={notices.withoutFile} mirrored={mirrored} />
      </div>
    </main>
  );
}
