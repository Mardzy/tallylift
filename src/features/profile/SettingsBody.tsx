import type * as React from 'react';
import { TitleBar } from '../../ui';
import { SettingsAppearance } from './SettingsAppearance';
import { SettingsConfirm } from './SettingsConfirm';
import { useSettingsContext } from './SettingsContext';
import { SettingsData } from './SettingsData';
import { SettingsHealth } from './SettingsHealth';
import { SettingsUnits } from './SettingsUnits';
import { SettingsWorkout } from './SettingsWorkout';
import { strings } from './strings';
import { useSettingsStyles } from './useSettingsStyles.styles';

/** The Settings screen's frame: title bar, the groups, and the confirm. */
export function SettingsBody({
  back,
  sync,
  className,
}: {
  back: string | null;
  sync?: React.ReactNode;
  className?: string;
}) {
  const mirrored = useSettingsContext(s => s.leftHanded);
  const classes = useSettingsStyles({ mirrored, className });
  return (
    <main>
      <TitleBar
        title={strings.settings.title}
        mirrored={mirrored}
        {...(back !== null && { backHref: back, backLabel: strings.back })}
      />
      <div className={classes.root}>
        <SettingsAppearance />
        <SettingsUnits />
        <SettingsWorkout />
        <SettingsData sync={sync} />
        <SettingsHealth />
      </div>
      <SettingsConfirm />
    </main>
  );
}
