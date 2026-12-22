import type * as React from 'react';
import { useStoryScrollStyles } from './useStoryScrollStyles.styles';

/** A short scroll container with tall content, so a story can show a sticky child sticking. For stories only. */
export function StoryScroll({ children }: { children: React.ReactNode }) {
  const classes = useStoryScrollStyles();
  return (
    <div className={classes.root}>
      <div className={classes.filler} />
      {children}
    </div>
  );
}
