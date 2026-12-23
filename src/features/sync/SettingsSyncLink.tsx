import { Caption1, Switch } from '@fluentui/react-components';
import * as React from 'react';
import { ListGroup, ListRow } from '../../ui';
import { strings } from './strings';
import { useSettingsSyncLinkState } from './useSettingsSyncLinkState';
import { useSettingsSyncLinkStyles } from './useSettingsSyncLinkStyles.styles';

/** Settings' rows for GitHub sync while it is connected: the sync screen's link and the update-check switch. */
export function SettingsSyncLink() {
  const { mirrored, checkOnSync, setCheckOnSync } = useSettingsSyncLinkState();
  const classes = useSettingsSyncLinkStyles();
  const hintId = React.useId();
  return (
    <div className={classes.root}>
      <ListGroup>
        <ListRow
          title={strings.settingsLink.title}
          secondary={strings.settingsLink.text}
          href="#/more/sync"
          mirrored={mirrored}
        />
      </ListGroup>
      <Switch
        checked={checkOnSync}
        label={strings.settingsLink.checkUpdates}
        labelPosition="before"
        className={classes.switch}
        aria-describedby={hintId}
        onChange={setCheckOnSync}
      />
      <Caption1 id={hintId} className={classes.hint}>
        {strings.settingsLink.checkUpdatesHint}
      </Caption1>
    </div>
  );
}
