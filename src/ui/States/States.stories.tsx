import { Body1, MessageBar, MessageBarBody, MessageBarActions } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { ListGroup } from '../ListGroup';
import { ListRow } from '../ListRow';
import { SkeletonRows } from '../SkeletonRows';

// Plain story text, in one place: lint keeps literals out of JSX and title props.
const text = {
  pick: 'Pick a state story.',
  loading: 'Loading',
  emptyTitle: 'Nothing here yet',
  emptyText: 'Say what the list will hold and what to do next.',
  next: 'Do the next thing',
  error: 'Something went wrong.',
  retry: 'Try again',
  offline: 'You are offline. Changes are saved and sync later.',
  first: 'First row',
  second: 'Second row',
  secondary: 'Secondary text',
};

/**
 * The five states every screen draws, built from the components above. Each story shows one.
 * Loading is `SkeletonRows` in the screen's own layout, never a full-screen spinner. Empty is `EmptyState` with one
 * action. Error is a danger `MessageBar` with Try again. Offline (sync on) is a warning `MessageBar`: changes are
 * saved and sync later. Normal is the screen.
 */
const meta = {
  title: 'ui/Shared states',
  tags: ['autodocs'],
  render: () => <Body1>{text.pick}</Body1>,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = { render: () => <SkeletonRows count={3} label={text.loading} /> };

export const Empty: Story = {
  render: () => (
    <EmptyState
      title={text.emptyTitle}
      text={text.emptyText}
      action={<Button appearance="primary">{text.next}</Button>}
    />
  ),
};

export const Error: Story = {
  render: () => (
    <MessageBar intent="error">
      <MessageBarBody>{text.error}</MessageBarBody>
      <MessageBarActions>
        <Button>{text.retry}</Button>
      </MessageBarActions>
    </MessageBar>
  ),
};

export const Offline: Story = {
  render: () => (
    <MessageBar intent="warning">
      <MessageBarBody>{text.offline}</MessageBarBody>
    </MessageBar>
  ),
};

/** The screen itself, here a `ListGroup` of `ListRow`s. */
export const Normal: Story = {
  render: () => (
    <ListGroup>
      <ListRow title={text.first} secondary={text.secondary} trailing={3} />
      <ListRow title={text.second} href="#second" />
    </ListGroup>
  ),
};
