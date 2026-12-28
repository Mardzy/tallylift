import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import type * as React from 'react';
import { Button, EmptyState, TitleBar } from '../../ui';
import { strings } from './strings';
import { useFolderCheckState } from './useFolderCheckState';
import { useFolderGateStyles } from './useFolderGateStyles.styles';

/**
 * The open screen, unless the data folder can't be read: then why, and a way to another folder. `keepOpen` leaves More
 * and what is under it (Settings, sync) reachable.
 */
export function FolderGate({ keepOpen, children }: { keepOpen: boolean; children: React.ReactNode }) {
  const { problem, readFailed, changeFolder } = useFolderCheckState();
  const classes = useFolderGateStyles();
  const change = (
    <Button appearance="primary" onClick={changeFolder}>
      {strings.folder.change}
    </Button>
  );
  if (problem && !keepOpen) {
    return (
      <main>
        <TitleBar title={strings.folder.title} />
        <EmptyState title={strings.folder.heading} text={problem} action={change} />
      </main>
    );
  }
  return (
    <>
      {readFailed && !keepOpen && (
        <MessageBar intent="warning" className={classes.bar}>
          <MessageBarBody>{strings.folder.someFailed}</MessageBarBody>
          <MessageBarActions>{change}</MessageBarActions>
        </MessageBar>
      )}
      {children}
    </>
  );
}
