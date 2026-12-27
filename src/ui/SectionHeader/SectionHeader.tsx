import { Subtitle1 } from '@fluentui/react-components';
import type * as React from 'react';
import { useSectionHeaderStyles } from './useSectionHeaderStyles.styles';

export interface SectionHeaderProps {
  /** The heading text. */
  children: React.ReactNode;
  /** The heading level, 2 by default (the page title is the h1). */
  level?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

/** A heading above a group of rows, in Barlow Condensed. */
export function SectionHeader({ children, level = 2, className }: SectionHeaderProps) {
  const root = useSectionHeaderStyles({ className });
  return (
    <Subtitle1 as={`h${level}`} className={root}>
      {children}
    </Subtitle1>
  );
}
