import type * as React from 'react';
import { useSettingsStore } from '../../shared/settings';
import { TitleBar } from '../../ui';
import { strings } from './strings';
import { useCoachPageStyles } from './useCoachPageStyles.styles';

export interface CoachPageProps {
  title: string;
  /** Where Back goes, or null when the shell shows none (AI coach is a sidebar item from 1024 px). */
  back: string | null;
  children: React.ReactNode;
  className?: string;
}

/** A screen's frame: the title bar with Back, then the screen. */
export function CoachPage({ title, back, children, className }: CoachPageProps) {
  const classes = useCoachPageStyles({ className });
  const mirrored = useSettingsStore(s => s.leftHanded);
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  return (
    <main>
      <TitleBar title={title} mirrored={mirrored} {...backProps} />
      <div className={classes.body}>{children}</div>
    </main>
  );
}
