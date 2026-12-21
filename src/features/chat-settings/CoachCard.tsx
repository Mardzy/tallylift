import { mergeClasses, Subtitle2 } from '@fluentui/react-components';
import type * as React from 'react';
import { coachCardClassNames, useCoachCardRootStyles, useCoachCardStyles } from './useCoachCardStyles.styles';

/** A white card with a heading, for About the AI coach. */
export function CoachCard({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const root = useCoachCardRootStyles();
  const classes = useCoachCardStyles();
  return (
    <section className={mergeClasses(coachCardClassNames.root, root, className)}>
      <Subtitle2 as="h2" className={classes.title}>
        {title}
      </Subtitle2>
      {children}
    </section>
  );
}
