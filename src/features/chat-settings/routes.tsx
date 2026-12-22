import type { Route } from '../../routes';
import { AboutCoachScreen } from './AboutCoachScreen';
import { CoachPage } from './CoachPage';
import { CoachScreen } from './CoachScreen';
import { KeyRoute } from './KeyRoute';
import { strings } from './strings';

/**
 * The AI coach's settings (#127). Back goes up: key and About → AI coach → More, drawn by the shell (none on AI coach
 * from 1024 px, where it is a sidebar item).
 */
export const routes: Route[] = [
  {
    path: 'more/coach',
    tab: 'more',
    parent: () => '#/more',
    render: () => (
      <CoachPage title={strings.title}>
        <CoachScreen />
      </CoachPage>
    ),
  },
  {
    path: 'more/coach/about',
    tab: 'more',
    parent: () => '#/more/coach',
    render: () => (
      <CoachPage title={strings.aboutTitle}>
        <AboutCoachScreen />
      </CoachPage>
    ),
  },
  { path: 'more/coach/key', tab: 'more', parent: () => '#/more/coach', render: () => <KeyRoute /> },
];
