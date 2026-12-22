import { ListGroup, ListRow } from '../../ui';
import { strings } from './strings';
import { useSettingsSyncLinkState } from './useSettingsSyncLinkState';

/** Settings' one row for GitHub sync while it is connected: it opens the sync screen. */
export function SettingsSyncLink() {
  const { mirrored } = useSettingsSyncLinkState();
  return (
    <ListGroup>
      <ListRow
        title={strings.settingsLink.title}
        secondary={strings.settingsLink.text}
        href="#/more/sync"
        mirrored={mirrored}
      />
    </ListGroup>
  );
}
