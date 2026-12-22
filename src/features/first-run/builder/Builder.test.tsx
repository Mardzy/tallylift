import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDraft, loadDraft } from '../../../shared/onboarding';
import { setSettings } from '../../../shared/settings';
import { stubNoAnimation } from '../../../ui/noAnimation';
import { Builder } from './Builder';

beforeAll(stubNoAnimation);
beforeEach(() => {
  clearDraft();
  window.scrollTo = vi.fn();
  location.hash = '#/build';
  setSettings({ leftHanded: false });
});
afterEach(() => {
  cleanup();
  clearDraft();
});

const choose = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

describe('Builder', () => {
  it('first step: asks how you want to train, with no Back, and goes on when you choose', () => {
    render(<Builder />);
    expect(screen.getByRole('heading', { level: 1, name: 'Build my split' })).toBeTruthy();
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('link', { name: 'View popular workout splits' }).getAttribute('href')).toBe(
      '#/splits/~popular',
    );
    choose(/not sure yet/);
    expect(screen.getByText('Step 2 of 3')).toBeTruthy();
  });

  it('sessions: the count and the names change the saved draft, and Back returns', () => {
    render(<Builder />);
    choose(/Build my own/);
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'More sessions' }));
    expect(screen.getByLabelText('Session 4 name')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Session 1 name'), { target: { value: 'Push' } });
    expect(loadDraft()?.customNames).toEqual(['Push', 'Session 2', 'Session 3', 'Session 4']);
    fireEvent.click(screen.getByRole('button', { name: 'Fewer sessions' }));
    expect(screen.queryByLabelText('Session 4 name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
  });

  it('Save and exit keeps the draft', () => {
    render(<Builder />);
    choose(/Build my own/);
    const exit = screen.getByRole('link', { name: 'Save and exit' });
    expect(exit.getAttribute('href')).toBe('#/today');
    expect(loadDraft()).toMatchObject({ from: 'own', step: 'sessions' });
  });

  it('Discard draft asks first, and Cancel keeps it', async () => {
    render(<Builder />);
    choose(/Build my own/);
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    expect(await screen.findByText('Discard this draft?')).toBeTruthy();
    expect(loadDraft()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(loadDraft()).not.toBeNull();
  });

  it('Discard throws the draft away and leaves', async () => {
    render(<Builder />);
    choose(/Build my own/);
    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(loadDraft()).toBeNull();
    expect(location.hash).toBe('#/today');
  });
});
