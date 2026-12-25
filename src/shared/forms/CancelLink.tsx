import { useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import { Button } from '../../ui';
import { stepBackTo } from './historyGuard';

/**
 * Cancel on a form: a link to the parent that steps back in history when the parent is the entry before the form, so
 * the cancelled form is not left behind for the next system Back to reopen. Without that entry it is a plain link.
 */
export function CancelLink({ href, children }: { href: string; children: React.ReactNode }) {
  const onClick = useEventCallback((event: React.MouseEvent) => {
    if (stepBackTo(href)) {
      event.preventDefault();
    }
  });
  return (
    <Button as="a" href={href} onClick={onClick}>
      {children}
    </Button>
  );
}
