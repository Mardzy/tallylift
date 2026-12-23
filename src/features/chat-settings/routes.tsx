import type { Route } from '../../routes';
import { AboutCoachScreen } from './AboutCoachScreen';
import { CoachPage } from './CoachPage';
import { CoachScreen } from './CoachScreen';
import { KeyRoute } from './KeyRoute';
import { strings } from './strings';

/**
 * The AI coach's settings (#127). Back goes up: key and About → AI coach → More, drawn by each screen's title bar (none on AI coach
 * from 1024 px, where it is a sidebar item).
 */
export const routes: Route[] = [
  {
    path: 'more/coach',
    tab: 'more',
    titled: true,
    parent: () => '#/more',
    render: c => (
      <CoachPage title={strings.title} back={c.back}>
        <CoachScreen />
      </CoachPage>
    ),
  },
  {
    path: 'more/coach/about',
    tab: 'more',
    titled: true,
    parent: () => '#/more/coach',
    render: c => (
      <CoachPage title={strings.aboutTitle} back={c.back}>
        <AboutCoachScreen />
      </CoachPage>
    ),
  },
  {
    path: 'more/coach/key',
    tab: 'more',
    titled: true,
    parent: () => '#/more/coach',
    render: c => <KeyRoute back={c.back} />,
  },
];
