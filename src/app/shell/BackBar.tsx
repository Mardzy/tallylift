import { useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import { stepBackTo } from '../../shared/forms';
import { Button, ChevronIcon } from '../../ui';
import { strings } from './strings';
import { useShellContext } from './shellContext';
import { useBackBarStyles } from './useBackBarStyles.styles';

/**
 * Back for a screen that has no title bar of its own yet: up to its parent route, never back in history. Each feature's
 * rebuild gives its screen a `TitleBar` with Back and sets `titled` on its route, and the shell stops drawing this.
 */
export function BackBar({ className }: { className?: string }) {
  const back = useShellContext(s => s.back);
  const titled = useShellContext(s => Boolean(s.screen.entry.titled));
  const leftHanded = useShellContext(s => s.leftHanded);
  const classes = useBackBarStyles({ mirrored: leftHanded, className });
  const onClick = useEventCallback((event: React.MouseEvent) => {
    if (back !== null && stepBackTo(back)) event.preventDefault();
  });
  if (back === null || titled) {
    return null;
  }
  return (
    <div className={classes.root}>
      <Button
        as="a"
        href={back}
        onClick={onClick}
        appearance="subtle"
        aria-label={strings.back}
        icon={<ChevronIcon direction={leftHanded ? 'right' : 'left'} />}
      />
    </div>
  );
}
