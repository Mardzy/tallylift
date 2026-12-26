import type { MenuProps } from '@fluentui/react-components';
import { Menu, MenuItem, MenuItemLink, MenuList, MenuPopover, MenuTrigger } from '@fluentui/react-components';
import * as React from 'react';
import { requestOpenCoach, useCoachButtonVisible } from '../../shared/coach';
import { Button } from '../../ui';
import { followFromOverlay, useBackToClose } from '../../ui/useBackToClose';
import { MoreIcon } from './MoreIcon';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** Train's `…` menu: Different session (not once a set is logged), Plan a session, Upcoming plans (only when there are some), Log a workout, Add activity, Overview and the AI coach (with a key, or until setup was offered). */
export function TrainMenu() {
  const started = useTrainScreenContext(s => s.swap.started);
  const openPlan = useTrainScreenContext(s => s.openPlan);
  const hasUpcoming = useTrainScreenContext(s => s.upcoming.length > 0);
  const openUpcoming = useTrainScreenContext(s => s.openUpcoming);
  const openSession = useTrainScreenContext(s => s.openSession);
  const coach = useCoachButtonVisible();
  const trigger = React.useRef<HTMLButtonElement>(null);
  // The AI coach's button fades out while Log set or a stepper is under it: this row is there whenever the button is.
  const openCoach = React.useCallback(() => requestOpenCoach(trigger.current), []);
  const [open, setOpen] = React.useState(false);
  const change = React.useCallback<NonNullable<MenuProps['onOpenChange']>>((_, data) => setOpen(data.open), []);
  const close = React.useCallback(() => setOpen(false), []);
  // Android's Back closes the menu instead of the app, like the sheets.
  useBackToClose(open, close);
  // Menu rows that lead to another screen give up the menu's layer first, so Back from there is one press.
  const go = (hash: string) => (e: React.MouseEvent) => followFromOverlay(e, () => void (location.hash = hash));
  return (
    <Menu open={open} onOpenChange={change}>
      <MenuTrigger disableButtonEnhancement>
        <Button ref={trigger} appearance="subtle" icon={<MoreIcon />} aria-label={strings.menu} />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem disabled={started} onClick={openSession}>
            {strings.menuDifferent}
          </MenuItem>
          <MenuItem onClick={openPlan}>{strings.menuPlan}</MenuItem>
          {hasUpcoming && <MenuItem onClick={openUpcoming}>{strings.menuUpcoming}</MenuItem>}
          <MenuItemLink href="#/oneoff" onClick={go('#/oneoff')}>
            {strings.menuLogWorkout}
          </MenuItemLink>
          <MenuItemLink href="#/activity" onClick={go('#/activity')}>
            {strings.menuAddActivity}
          </MenuItemLink>
          <MenuItemLink href="#/today/overview" onClick={go('#/today/overview')}>
            {strings.menuOverview}
          </MenuItemLink>
          {coach && <MenuItem onClick={openCoach}>{strings.menuAiCoach}</MenuItem>}
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
