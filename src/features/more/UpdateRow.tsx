import { ListGroup, ListRow } from '../../ui';
import { externalLinkStrings, useExternalOpener } from '../../shared/external-link';
import { strings } from './strings';

/** "Update available": a newer release is known. Opens its GitHub page in the browser. No pop-up, no badge. */
export function UpdateRow({ update, mirrored }: { update: { version: string; url: string }; mirrored: boolean }) {
  const { open } = useExternalOpener(update.url);
  return (
    <ListGroup>
      <ListRow
        title={strings.update.title}
        secondary={strings.update.secondary({ version: update.version })}
        onClick={open}
        hint={externalLinkStrings.opensInBrowser}
        mirrored={mirrored}
      />
    </ListGroup>
  );
}
