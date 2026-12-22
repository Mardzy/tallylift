import { Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from '@fluentui/react-components';
import * as React from 'react';
import { requestOpenCoach } from '../../shared/coach';
import { Button } from '../../ui';
import { MoreIcon } from './MoreIcon';
import { strings } from './strings';

/** Train's `…` menu. Today it holds the AI coach, because the floating button fades out while Log set is under it. */
export function TrainMenu() {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const openCoach = React.useCallback(() => requestOpenCoach(trigger.current), []);
  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button ref={trigger} appearance="subtle" icon={<MoreIcon />} aria-label={strings.menu} />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem onClick={openCoach}>{strings.menuAiCoach}</MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  );
}
