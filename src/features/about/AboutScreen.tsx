import { externalLinkStrings, useExternalOpener } from '../../shared/external-link';
import { disclaimerSections, disclaimerStrings } from '../../shared/disclaimer';
import { APP_VERSION } from '../../shared/version';
import { ListGroup, ListRow, SectionHeader, TitleBar } from '../../ui';
import { licenceStrings } from './licences/strings';
import { privacySections } from './privacySections';
import { privacy, strings } from './strings';
import { UpdateCheckRow } from './UpdateCheckRow';
import { UpdateCheckStatus } from './UpdateCheckStatus';
import { whatsNewStrings } from './whats-new/strings';
import { useAboutState } from './useAboutState';
import { useAboutStyles } from './useAboutStyles.styles';

export interface AboutScreenProps {
  /** Where Back goes, or null when the shell shows none (from 1024 px About is a sidebar item). */
  back: string | null;
  className?: string;
}

const INSPIRED_BY = 'https://www.instagram.com/pathradecha/';
const ISSUES = 'https://github.com/Mardzy/tallylift/issues';

/** About and credits, at #/more/about. */
export function AboutScreen({ back, className }: AboutScreenProps) {
  const { mirrored, update } = useAboutState();
  const { open: openInspired } = useExternalOpener(INSPIRED_BY);
  const { open: openIssues } = useExternalOpener(ISSUES);
  const classes = useAboutStyles({ className });
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} {...backProps} />
      <section className={classes.root} aria-label={strings.credits}>
        <ListGroup header={<SectionHeader>{strings.credits}</SectionHeader>}>
          <ListRow title={strings.appName} secondary={strings.appText} mirrored={mirrored} />
          <ListRow title={strings.version({ version: APP_VERSION })} mirrored={mirrored} />
          <UpdateCheckRow update={update} mirrored={mirrored} />
          <ListRow
            title={whatsNewStrings.row}
            secondary={whatsNewStrings.rowText}
            href="#/more/about/whats-new"
            mirrored={mirrored}
          />
          <ListRow
            title={strings.issues}
            secondary={strings.issuesText}
            onClick={openIssues}
            hint={externalLinkStrings.opensInBrowser}
            mirrored={mirrored}
          />
          <ListRow
            title={licenceStrings.row}
            secondary={licenceStrings.rowText}
            href="#/more/about/licences"
            mirrored={mirrored}
          />
          <ListRow
            title={strings.inspired}
            secondary={strings.inspiredText}
            onClick={openInspired}
            hint={externalLinkStrings.opensInBrowser}
            mirrored={mirrored}
          />
        </ListGroup>
        <UpdateCheckStatus update={update} />
      </section>
      <section className={classes.root} aria-label={disclaimerStrings.title}>
        <ListGroup header={<SectionHeader>{disclaimerStrings.title}</SectionHeader>}>
          {disclaimerSections.map(({ heading, text }) => (
            <ListRow key={heading} title={heading} secondary={text} mirrored={mirrored} />
          ))}
        </ListGroup>
      </section>
      <section className={classes.root} aria-label={privacy.title}>
        <ListGroup header={<SectionHeader>{privacy.title}</SectionHeader>}>
          {privacySections.map(({ heading, text }) => (
            <ListRow key={heading} title={heading} secondary={text} mirrored={mirrored} />
          ))}
        </ListGroup>
      </section>
    </main>
  );
}
