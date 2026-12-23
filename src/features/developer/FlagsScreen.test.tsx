import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isFlagOn, setFlag } from '../../shared/flags';
import { FlagsScreen } from './FlagsScreen';

const renderScreen = () =>
  render(
    <FluentProvider theme={webLightTheme}>
      <FlagsScreen />
    </FluentProvider>,
  );

afterEach(cleanup);

beforeEach(() => {
  localStorage.clear();
  act(() => setFlag('flagExample', null));
});

describe('FlagsScreen', () => {
  it('turns a flag on and resets it', () => {
    renderScreen();
    const flag = screen.getByRole('switch', { name: 'flagExample' });
    expect((flag as HTMLInputElement).checked).toBe(false);
    fireEvent.click(flag);
    expect(isFlagOn('flagExample')).toBe(true);
    expect((flag as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Reset\ all\ to\ defaults/ }));
    expect(isFlagOn('flagExample')).toBe(false);
  });

  it('links to the UI gallery', () => {
    renderScreen();
    expect(screen.getByRole('link', { name: /^UI\ gallery/ }).getAttribute('href')).toBe(
      '#/more/settings/developer/gallery',
    );
  });
});
