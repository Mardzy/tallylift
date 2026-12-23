import type { Route } from '../../routes';
import { DeveloperPage } from './DeveloperPage';
import { FlagExample } from './FlagExample';
import { FlagsScreen } from './FlagsScreen';
import { strings } from './strings';

/** Feature flags, and the example screen that stays hidden until its flag is on. */
export const routes: Route[] = [
  {
    path: 'more/settings/developer',
    tab: 'more',
    titled: true,
    parent: () => '#/more/settings',
    render: c => (
      <DeveloperPage title={strings.flagsTitle} back={c.back}>
        <FlagsScreen />
      </DeveloperPage>
    ),
  },
  // Behind the flagExample flag (#64): shows that a flagged route stays hidden until the flag is on.
  {
    path: 'more/flag-example',
    tab: 'more',
    titled: true,
    flag: 'flagExample',
    parent: () => '#/more',
    render: c => (
      <DeveloperPage title={strings.exampleTitle} back={c.back}>
        <FlagExample />
      </DeveloperPage>
    ),
  },
];
