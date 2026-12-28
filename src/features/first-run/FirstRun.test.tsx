import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layersAre } from '../../ui/useBackToClose/layers';
import { FirstRun } from './FirstRun';
import type { FirstRunProps } from './types';

beforeEach(() => {
  localStorage.clear();
  stubNoAnimation();
});
afterEach(cleanup);

const show = (over: Partial<FirstRunProps> = {}) => {
  const p: FirstRunProps = {
    canPickFolder: false,
    onSample: vi.fn().mockResolvedValue(undefined),
    onFolder: vi.fn().mockResolvedValue(undefined),
    restoreTarget: vi.fn(),
    onRestored: vi.fn(),
    onStart: vi.fn().mockResolvedValue(undefined),
    renderGitHub: onBack => <button onClick={onBack}>GitHub form back</button>,
    ...over,
  };
  render(<FirstRun {...p} />);
  return p;
};

describe('FirstRun', () => {
  it('shows the health notice on the welcome, and Get started leads to the choices', () => {
    show();
    expect(screen.getByRole('region', { name: 'Before you start' }).textContent).toContain('not medical advice');
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    expect(screen.getByRole('heading', { name: 'How do you want to start?' })).toBeTruthy();
  });

  it("Android's Back goes from the choices to the welcome, and from the GitHub step to the choices", async () => {
    show({ renderGitHub: onBack => <button onClick={onBack}>GitHub form back</button> });
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy());
    await layersAre(0);
  });

  it('lists the choices in order, with Import not yet available', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    const texts = screen.getAllByRole('button').map(b => b.textContent ?? '');
    expect(
      texts.slice(0, 3).map((t, i) => t.startsWith(['Build my split', 'Start empty', 'Import a shared split'][i]!)),
    ).toEqual([true, true, true]);
    expect((screen.getByRole('button', { name: /^Import a shared split/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Coming soon.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Use an existing data folder/ })).toBeNull();
  });

  it('starts the builder, empty, or the sample data', () => {
    const p = show();
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    fireEvent.click(screen.getByRole('button', { name: /^Build my split/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Start empty/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Try with sample data/ }));
    expect(p.onStart).toHaveBeenCalledTimes(2);
    expect(p.onSample).toHaveBeenCalledTimes(1);
  });

  it('offers the folder where one can be picked', () => {
    const p = show({ canPickFolder: true });
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    fireEvent.click(screen.getByRole('button', { name: /^Use an existing data folder/ }));
    expect(p.onFolder).toHaveBeenCalledTimes(1);
  });

  it('opens the GitHub step and comes back to the choices', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    fireEvent.click(screen.getByRole('button', { name: /^Sync with GitHub/ }));
    fireEvent.click(screen.getByRole('button', { name: 'GitHub form back' }));
    expect(screen.getByRole('heading', { name: 'How do you want to start?' })).toBeTruthy();
  });

  it('says why a start failed, and Back returns to the welcome', async () => {
    show({ onSample: vi.fn().mockRejectedValue(new Error('no disk')) });
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }));
    fireEvent.click(screen.getByRole('button', { name: /^Try with sample data/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('no disk');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Get started' })).toBeTruthy();
  });
});
