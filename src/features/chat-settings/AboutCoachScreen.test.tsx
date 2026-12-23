import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { AboutCoachScreen } from './AboutCoachScreen';
import { links } from './links';

const renderScreen = () =>
  render(
    <FluentProvider theme={webLightTheme}>
      <AboutCoachScreen />
    </FluentProvider>,
  );

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
});

describe('AboutCoachScreen', () => {
  it('has every point the issue asks for', () => {
    renderScreen();
    for (const heading of [
      'What it does',
      'Your own API key',
      'What it costs',
      "It's optional",
      'How to get a key',
      'Privacy',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
    }
    expect(screen.getByText(/isn't part of a Claude Pro or Max subscription/)).toBeTruthy();
    expect(screen.getByText(/sent to Anthropic/)).toBeTruthy();
    expect(screen.getByText(/never goes into your data folder or to GitHub/)).toBeTruthy();
    expect(screen.getByText(/separate from the coach plugin/)).toBeTruthy();
  });

  it('opens each Console link in the browser, not in the app', () => {
    renderScreen();
    const steps = screen.getByRole('heading', { name: 'How to get a key' }).parentElement!;
    for (const [name, href] of [
      ['Claude Console', links.console],
      ['Add credits', links.credits],
      ['Create an API key', links.keys],
      ['monthly spend limit', links.limit],
      ['top up', links.credits],
    ] as const) {
      const link = within(steps).getByRole('link', { name });
      expect(link.getAttribute('href')).toBe(href);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
    }
  });

  it('ends with Get started to the key form while there is no key, and not after', () => {
    renderScreen();
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe('#/more/coach/key');
    cleanup();
    useCoachStore.setState({ apiKey: 'sk-ant-one' });
    renderScreen();
    expect(screen.queryByRole('link', { name: 'Get started' })).toBeNull();
  });
});
