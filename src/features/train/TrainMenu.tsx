import { Menu, MenuItem, MenuItemLink, MenuList, MenuPopover, MenuTrigger } from '@fluentui/react-components';
import { Button } from '../../ui';
import { MoreIcon } from './MoreIcon';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** Train's `…` menu: Different session (not once a set is logged), Log a workout and Overview. */
export function TrainMenu() {
  const started = useTrainScreenContext(s => s.swap.started);
  const openSession = useTrainScreenContext(s => s.openSession);
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button appearance="subtle" icon={<MoreIcon />} aria-label={strings.menu} />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem disabled={started} onClick={openSession}>
            {strings.menuDifferent}
          </MenuItem>
          <MenuItemLink href="#/oneoff">{strings.menuLogWorkout}</MenuItemLink>
          <MenuItemLink href="#/today/overview">{strings.menuOverview}</MenuItemLink>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
