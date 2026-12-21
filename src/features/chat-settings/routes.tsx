import type { Route } from '../../routes';
import { AboutCoachScreen } from './AboutCoachScreen';
import { CoachPage } from './CoachPage';
import { CoachScreen } from './CoachScreen';
import { KeyRoute } from './KeyRoute';
import { strings } from './strings';

/**
 * The AI coach's settings (#127). Back goes up: key and About → AI coach → More. They sit before the About screen's
 * `more/*` catch-all, which would otherwise take them.
 */
export const routes: Route[] = [
  {
    path: 'more/coach',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: () => (
      <CoachPage title={strings.title} backHref="#/more" backLabel={strings.backToMore}>
        <CoachScreen />
      </CoachPage>
    ),
  },
  {
    path: 'more/coach/about',
    tab: 'more',
    titled: true,
    parent: () => '#/more/coach',
    render: () => (
      <CoachPage title={strings.aboutTitle} backHref="#/more/coach" backLabel={strings.backToCoach}>
        <AboutCoachScreen />
      </CoachPage>
    ),
  },
  { path: 'more/coach/key', tab: 'more', titled: true, parent: () => '#/more/coach', render: () => <KeyRoute /> },
];
