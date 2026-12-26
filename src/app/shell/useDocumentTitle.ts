import * as React from 'react';
import { strings } from './strings';

/** The title for the screen on show: its one h1 (every screen's TitleBar draws it), else just the app's name. */
export function titleFor(root: ParentNode): string {
  const heading = root.querySelector('h1')?.textContent?.trim();
  return heading ? strings.tabTitle(heading) : strings.appName;
}

/**
 * Keeps the browser tab's title in step with the screen: "Settings - TallyLift" (WCAG 2.4.2). A screen draws its heading
 * after the route changes (data loads first) and some headings change in place (an exercise's name), so the title
 * follows the h1 itself rather than the route.
 */
export function useDocumentTitle(route: string) {
  React.useEffect(() => {
    const update = () => {
      const title = titleFor(document.body);
      if (document.title !== title) document.title = title;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [route]);
}
