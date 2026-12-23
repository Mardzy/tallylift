import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { releasesBody } from '../../../lib/releases/fixtures';
import { APP_VERSION } from '../../shared/version';
import { AboutScreen } from './AboutScreen';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(fetchFn: typeof fetch) {
  vi.stubGlobal('fetch', fetchFn);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AboutScreen back={null} />
    </QueryClientProvider>,
  );
}
const json = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('Check for updates', () => {
  it('sends nothing until the row is tapped', () => {
    const fetchFn = json(200, []);
    open(fetchFn as unknown as typeof fetch);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')?.textContent).toBe('');
  });

  it('says you have the latest version', async () => {
    open(json(200, releasesBody([{ tag: `v${APP_VERSION}` }])) as unknown as typeof fetch);
    fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
    expect(await screen.findByText(`You have the latest version (${APP_VERSION})`)).toBeTruthy();
  });

  it('offers a newer release with a link to its page', async () => {
    open(json(200, releasesBody([{ tag: 'v99.0.0' }])) as unknown as typeof fetch);
    fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
    expect(await screen.findByText('Version 99.0.0 is available')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Open release page' });
    expect(link.getAttribute('href')).toBe('https://github.com/Mardzy/tallylift/releases/tag/v99.0.0');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('says what happened when offline, and can be tried again', async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(JSON.stringify(releasesBody([{ tag: `v${APP_VERSION}` }])), { status: 200 }));
    open(fetchFn as unknown as typeof fetch);
    fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
    expect(await screen.findByText(/Couldn't reach GitHub/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
    await waitFor(() => expect(screen.getByText(/You have the latest version/)).toBeTruthy());
    expect(screen.queryByText(/Couldn't reach GitHub/)).toBeNull();
  });

  it('says when GitHub is limiting requests', async () => {
    open(json(403, { message: 'rate limit' }) as unknown as typeof fetch);
    fireEvent.click(screen.getByRole('button', { name: /Check for updates/ }));
    expect(await screen.findByText(/limiting requests/)).toBeTruthy();
  });
});
