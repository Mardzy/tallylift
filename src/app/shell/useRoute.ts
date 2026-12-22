import * as React from 'react';
import { resolve } from '../../routes';
import { trackHistory } from '../../shared/forms/historyGuard';

export type ResolvedRoute = ReturnType<typeof resolve>;

/** The route the address bar holds. An old or unknown link is replaced there, so Back never lands on it. */
function read(): ResolvedRoute {
  const route = resolve(location.hash.replace(/^#\/?/, ''));
  if (route.redirected) {
    history.replaceState(history.state, '', `#/${route.route}`);
  }
  return route;
}

/** Hash routes (#/today, #/profile/quick-add): deep links and the browser's back button work with no router library. */
export function useRoute(): ResolvedRoute {
  const [route, setRoute] = React.useState(read);
  React.useEffect(() => {
    trackHistory(); // so a changed form can tell Back from a link
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
