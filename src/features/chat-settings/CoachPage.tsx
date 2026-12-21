import type * as React from 'react';
import Page from '../../Page';
import { Button } from '../../ui';

/** A screen's frame until the shell's title bar (#85) shows Back itself: the page, and a link up to its parent. */
export function CoachPage({
  title,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  backHref: string;
  backLabel: string;
  children: React.ReactNode;
}) {
  return (
    <Page title={title}>
      <Button as="a" href={backHref} appearance="subtle">
        {backLabel}
      </Button>
      {children}
    </Page>
  );
}
