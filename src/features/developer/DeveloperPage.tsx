import type * as React from 'react';
import { useSettingsStore } from '../../shared/settings';
import { TitleBar } from '../../ui';
import { strings } from './strings';
import { useDeveloperPageStyles } from './useDeveloperPageStyles.styles';

export interface DeveloperPageProps {
  title: string;
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
  children: React.ReactNode;
  className?: string;
}

/** A developer screen's frame: the title bar with Back, then the screen. */
export function DeveloperPage({ title, back, children, className }: DeveloperPageProps) {
  const classes = useDeveloperPageStyles({ className });
  const mirrored = useSettingsStore(s => s.leftHanded);
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  return (
    <main>
      <TitleBar title={title} mirrored={mirrored} {...backProps} />
      <div className={classes.body}>{children}</div>
    </main>
  );
}
