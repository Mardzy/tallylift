import { Body1 } from '@fluentui/react-components';
import { useSettingsStore } from '../../../shared/settings';
import { TitleBar } from '../../../ui';
import { bundledReleases, type Release } from './changelog';
import { ReleaseGroup } from './ReleaseGroup';
import { whatsNewStrings } from './strings';
import { useWhatsNewStyles } from './useWhatsNewStyles.styles';

export interface WhatsNewScreenProps {
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  /** The releases to show; the bundled CHANGELOG.md unless a test or story gives others. */
  releases?: Release[];
  className?: string;
}

/** What changed in each release, at #/more/about/whats-new, from the changelog bundled with the app. */
export function WhatsNewScreen({ back, releases = bundledReleases, className }: WhatsNewScreenProps) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const classes = useWhatsNewStyles({ className });
  const backProps = back === null ? {} : { backHref: back, backLabel: whatsNewStrings.back };
  return (
    <main>
      <TitleBar title={whatsNewStrings.title} mirrored={mirrored} {...backProps} />
      <div className={classes.root}>
        {releases.length === 0 && <Body1>{whatsNewStrings.empty}</Body1>}
        {releases.map(release => (
          <ReleaseGroup key={release.version} release={release} mirrored={mirrored} />
        ))}
      </div>
    </main>
  );
}
