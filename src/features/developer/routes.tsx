import Page from '../../Page';
import type { Route } from '../../routes';
import { FlagExample } from './FlagExample';
import { FlagsScreen } from './FlagsScreen';
import { GalleryScreen } from './GalleryScreen';
import { strings } from './strings';

/** Feature flags, and the example screen that stays hidden until its flag is on. */
export const routes: Route[] = [
  {
    path: 'profile/settings/developer',
    tab: 'more',
    parent: () => '#/profile/settings',
    render: () => (
      <Page title={strings.flagsTitle}>
        <FlagsScreen />
      </Page>
    ),
  },
  {
    path: 'profile/settings/developer/gallery',
    tab: 'more',
    parent: () => '#/profile/settings/developer',
    render: () => (
      <Page title={strings.galleryTitle}>
        <GalleryScreen />
      </Page>
    ),
  },
  // Behind the flagExample flag (#64): shows that a flagged route stays hidden until the flag is on.
  {
    path: 'more/flag-example',
    tab: 'more',
    flag: 'flagExample',
    parent: () => '#/more',
    render: () => (
      <Page title={strings.exampleTitle}>
        <FlagExample />
      </Page>
    ),
  },
];
