import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { GalleryScreen } from './GalleryScreen';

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
    for (const name of ['Icon tiles', 'List rows', 'Title bars', 'Empty and loading', 'List and detail']) {
      expect(screen.getByRole('heading', { name, level: 2 })).toBeTruthy();
    }
  });

  it('has a link row, a Back link and an empty state', () => {
    stubMatchMedia(360);
    show();
    expect(screen.getByRole('link', { name: 'Row that links' })).toBeTruthy();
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
});
