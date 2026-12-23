import { Link } from '@fluentui/react-components';
import * as React from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { openExternal } from './openExternal';

/**
 * A link to a page outside the app. It keeps a real `href` (so it reads as a link and can be copied), and in the
 * app it opens the system browser through `openExternal` instead of navigating the webview.
 */
export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const open = React.useCallback(
    (event: React.MouseEvent) => {
      if (!isTauri()) return;
      event.preventDefault();
      void openExternal(href);
    },
    [href],
  );
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" onClick={open}>
      {children}
    </Link>
  );
}
