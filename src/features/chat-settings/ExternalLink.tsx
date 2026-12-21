import { Link } from '@fluentui/react-components';
import type * as React from 'react';

/** A link that opens in the browser, not in the app. */
export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  );
}
