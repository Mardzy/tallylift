import { Body1, Subtitle1 } from '@fluentui/react-components';
import type * as React from 'react';
import { useEmptyStateStyles } from './useEmptyStateStyles.styles';

export interface EmptyStateProps {
  /** A decorative icon. */
  icon?: React.ReactNode;
  title: string;
  text?: string;
  /** One button or link. */
  action?: React.ReactNode;
  className?: string;
}

/** What a list shows when there is nothing in it yet, with one thing to do next. */
export function EmptyState({ icon, title, text, action, className }: EmptyStateProps) {
  const classes = useEmptyStateStyles({ className });
  return (
    <div className={classes.root}>
      {icon && (
        <span className={classes.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <Subtitle1 as="h2">{title}</Subtitle1>
      {text && <Body1 className={classes.text}>{text}</Body1>}
      {action}
    </div>
  );
}
