import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExternalLinkButton } from './ExternalLinkButton';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);
vi.mock('../../toast', () => ({ showToast: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ExternalLinkButton', () => {
  it('is a link that opens the system browser in the app', () => {
    render(<ExternalLinkButton href="https://example.com/r">Open</ExternalLinkButton>);
    const link = screen.getByRole('link', { name: 'Open' });
    expect(link.getAttribute('href')).toBe('https://example.com/r');
    expect(fireEvent.click(link)).toBe(false);
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com/r');
  });
  it('takes the primary look by default and the secondary one when asked', () => {
    render(
      <>
        <ExternalLinkButton href="https://example.com/a">Primary</ExternalLinkButton>
        <ExternalLinkButton href="https://example.com/b" appearance="secondary">
          Secondary
        </ExternalLinkButton>
      </>,
    );
    const primary = screen.getByRole('link', { name: 'Primary' }).className;
    const secondary = screen.getByRole('link', { name: 'Secondary' }).className;
    expect(primary).not.toBe(secondary);
  });
});
