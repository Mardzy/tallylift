import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp } from '../../../.storybook/scene/appScreens';
import { openDialogFrom } from '../../../.storybook/scene/screenSteps';
import { withScreen } from '../../../.storybook/scene/screen';

/**
 * GitHub sync on a device connected to a fake GitHub repository (`me/training`) that holds the sample data (athlete
 * Sam, clock frozen at 2026-12-11): each story is the app opened on the sync screen, or on Settings, with the sync in
 * one state. The fake answers `fetch` in the page, so there is no real network and no real token. Journeys (Sync now,
 * Keep mine, Put back) are Playwright's.
 */
const meta = {
  title: 'Screens/GitHub sync',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The repository and branch, and "Everything is synced" once the first sync has pulled the files. */
export const Synced: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'synced' })],
};

/**
 * A set logged on this device waits as "1 change waiting to sync". The sync pushes when the page goes to the background
 * (and 10 minutes after the last change), so leaving this tab and coming back shows it synced.
 */
export const ChangeWaiting: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'waiting' })],
};

/** With no network the change stays on the device and the status says so. */
export const Offline: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'offline' })],
};

/** The same line changed here and on GitHub: the file waits for Keep mine or Keep GitHub's. */
export const FileNeedsAChoice: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'conflict' })],
};

/** Keep GitHub's took GitHub's file and set this device's aside, with Put back and Delete. */
export const SetAsideCopy: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'copies' })],
};

/** Disconnect asks first; the token is removed only when confirmed. */
export const DisconnectAsks: Story = {
  decorators: [withScreen({ route: 'more/sync', github: 'synced' })],
  play: openDialogFrom('Disconnect', 'Disconnect GitHub?'),
};

/** Settings while connected: one GitHub sync row replaces the data folder row. */
export const SettingsConnected: Story = {
  decorators: [withScreen({ route: 'more/settings', github: 'synced' })],
};

/** Settings while a file needs a choice: the row says so. */
export const SettingsWithConflict: Story = {
  decorators: [withScreen({ route: 'more/settings', github: 'conflict' })],
};
