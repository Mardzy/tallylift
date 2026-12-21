import { Body1, Caption1 } from '@fluentui/react-components';
import type * as React from 'react';
import { ChevronIcon } from '../ChevronIcon';
import { useListRowStyles } from './useListRowStyles.styles';

export interface ListRowContentProps {
  title: string;
  secondary: string | undefined;
  trailing: React.ReactNode;
  tile: React.ReactNode;
  linked: boolean;
  mirrored: boolean;
  titleId: string;
  secondaryId: string;
}

/** What a row shows, the same whether it is a link or plain. */
export function ListRowContent(props: ListRowContentProps) {
  const classes = useListRowStyles({ hasTile: Boolean(props.tile), mirrored: props.mirrored });
  return (
    <>
      {props.tile}
      <span className={classes.text}>
        <Body1 id={props.titleId}>{props.title}</Body1>
        {props.secondary && (
          <Caption1 id={props.secondaryId} className={classes.secondary}>
            {props.secondary}
          </Caption1>
        )}
      </span>
      {props.trailing !== undefined && props.trailing !== null && (
        <span className={classes.trailing}>{props.trailing}</span>
      )}
      {props.linked && <ChevronIcon direction={props.mirrored ? 'left' : 'right'} className={classes.chevron} />}
    </>
  );
}
