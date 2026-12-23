import { Link } from '@fluentui/react-components';
import type * as React from 'react';
import { externalLinkStrings } from './strings';
import { useExternalOpener } from './useExternalOpener';

/**
 * A link to a page outside the app. It keeps a real `href` (so it reads as a link and can be copied), and in the
 * app it opens the system browser instead of navigating the webview.
 */
export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const { onLinkClick } = useExternalOpener(href);
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={externalLinkStrings.opensInBrowser}
      onClick={onLinkClick}
    >
      {children}
    </Link>
  );
}
