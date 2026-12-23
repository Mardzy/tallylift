import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { GalleryScreen } from './GalleryScreen';

beforeAll(stubNoAnimation);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const show = () =>
  render(
    <FluentProvider theme={webLightTheme}>
      <GalleryScreen />
    </FluentProvider>,
  );

describe('GalleryScreen', () => {
  it('shows a section for every kind of component', () => {
    stubMatchMedia(360);
    show();
    for (const name of [
      'Buttons',
      'Action rows',
      'Segmented and stepper',
      'Sheets and dialogs',
      'Icon tiles',
      'List rows',
      'Title bars',
      'Empty and loading',
      'Plan editor',
      'Plan editor, left-handed',
      'Rotation editor',
      'Rotation editor, left-handed',
      'List and detail',
    ]) {
      expect(screen.getByRole('heading', { name, level: 2 })).toBeTruthy();
    }
  });

  it('has a link row, a Back link and an empty state', () => {
    stubMatchMedia(360);
    show();
    expect(screen.getByRole('link', { name: /^Row\ that\ links/ })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Back' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Nothing here yet' })).toBeTruthy();
    expect(screen.getByLabelText('Loading rows')).toBeTruthy();
  });

  it('on a phone the switch swaps list and detail; on a laptop both show', () => {
    stubMatchMedia(360);
    show();
    expect(screen.queryByText(/The detail pane/)).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Show detail' }));
    expect(screen.getByText(/The detail pane/)).toBeTruthy();
    expect(screen.queryByText(/The list pane/)).toBeNull();
    cleanup();
    stubMatchMedia(1280);
    show();
    expect(screen.getByText(/The list pane/)).toBeTruthy();
    expect(screen.getByText(/The detail pane/)).toBeTruthy();
  });

  it('has a radiogroup, a stepper, and buttons that open the sheet and the dialogs', () => {
    stubMatchMedia(360);
    show();
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeTruthy();
    expect(screen.getByRole('spinbutton', { name: 'Weight' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(screen.getByRole('radio', { name: 'Dark' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^Open\ danger\ confirm/ }));
    expect(screen.getByRole('dialog', { name: 'Delete this set?' })).toBeTruthy();
  });
});
