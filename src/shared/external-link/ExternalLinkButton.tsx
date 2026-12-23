import type * as React from 'react';
import { Button } from '../../ui';
import { externalLinkStrings } from './strings';
import { useExternalOpener } from './useExternalOpener';

/** A button-styled link to a page outside the app; opens like `ExternalLink`. */
export function ExternalLinkButton({
  href,
  appearance = 'primary',
  children,
}: {
  href: string;
  appearance?: 'primary' | 'secondary';
  children: React.ReactNode;
}) {
  const { onLinkClick } = useExternalOpener(href);
  return (
    <Button
      as="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={externalLinkStrings.opensInBrowser}
      appearance={appearance}
      onClick={onLinkClick}
    >
      {children}
    </Button>
  );
}
