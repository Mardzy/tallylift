import { Caption1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import type * as React from 'react';
import { restoreStrings } from '../../shared/restore';
import { Button, ListGroup, ListRow, SectionHeader } from '../../ui';
import { useSettingsContext } from './SettingsContext';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

const text = strings.settings;

/** Where the data lives: the GitHub row while sync is connected, the sample data's two actions, or the folder. */
export function SettingsData({ sync }: { sync?: React.ReactNode }) {
  const dir = useSettingsContext(s => s.dir);
  const sampleData = useSettingsContext(s => s.sampleData);
  const failure = useSettingsContext(s => s.failure);
  const askFolder = useSettingsContext(s => s.askFolder);
  const askReset = useSettingsContext(s => s.askReset);
  const askStop = useSettingsContext(s => s.askStop);
  const exportNote = useSettingsContext(s => s.exportNote);
  const exporting = useSettingsContext(s => s.exporting);
  const startExport = useSettingsContext(s => s.startExport);
  const restore = useSettingsContext(s => s.restore);
  const mirrored = useSettingsContext(s => s.leftHanded);
  const classes = useSettingsStyles({ mirrored });
  return (
    <section aria-label={text.dataHeader} className={classes.section}>
      <SectionHeader>{text.dataHeader}</SectionHeader>
      {failure && (
        <MessageBar intent="error">
          <MessageBarBody>{failure}</MessageBarBody>
        </MessageBar>
      )}
      {sync}
      {!sync && sampleData && (
        <>
          <Caption1 className={classes.hint}>{text.sampleNote}</Caption1>
          <div className={classes.actions}>
            <Button onClick={askReset}>{text.resetSample}</Button>
            <Button onClick={askStop}>{text.stopSample}</Button>
          </div>
        </>
      )}
      {!sync && !sampleData && (
        <>
          <ListGroup>
            <ListRow title={text.dataFolder} secondary={dir} mirrored={mirrored} />
          </ListGroup>
          <div className={classes.actions}>
            <Button onClick={askFolder}>{text.changeFolder}</Button>
          </div>
        </>
      )}
      {exportNote && (
        <MessageBar intent="warning">
          <MessageBarBody>{exportNote}</MessageBarBody>
        </MessageBar>
      )}
      {restore.failure && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{restore.failure}</MessageBarBody>
        </MessageBar>
      )}
      <ListGroup>
        <ListRow
          title={text.exportRow}
          secondary={text.exportHint}
          onClick={startExport}
          disabled={exporting}
          mirrored={mirrored}
        />
        <ListRow
          title={restoreStrings.row}
          secondary={restoreStrings.hint}
          onClick={restore.pick}
          disabled={restore.busy}
          mirrored={mirrored}
        />
      </ListGroup>
    </section>
  );
}
