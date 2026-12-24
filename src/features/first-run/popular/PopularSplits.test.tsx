import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearDraft, exampleDraft, loadDraft, saveDraft } from '../../../shared/onboarding';
import { stubNoAnimation } from '../../../ui/noAnimation';
import { PopularSplits } from './PopularSplits';

beforeEach(() => {
  stubNoAnimation();
  clearDraft();
  location.hash = '#/splits/~popular';
});
afterEach(() => {
  cleanup();
  clearDraft();
});

const header = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

describe('PopularSplits', () => {
  it('draws Back to Splits inside the page when its route has a parent', () => {
    render(<PopularSplits parent="#/splits" />);
    const up = screen.getByRole('link', { name: 'Back to Splits' });
    expect(up.getAttribute('data-href')).toBe('#/splits');
    expect(up.closest('main')).not.toBeNull();
  });

  it('shows the title, the lead, the way back and four folded examples', () => {
    render(<PopularSplits />);
    expect(screen.getByRole('heading', { level: 1, name: 'Popular workout splits' })).toBeTruthy();
    expect(screen.getByText(/The best one is the one you'll keep doing/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to Build my split' }).getAttribute('href')).toBe('#/build');
    for (const name of ['Full body', 'Upper / lower', 'Push / pull / legs', 'Body-part split']) {
      expect(header(name)).toBeTruthy();
    }
    expect(screen.queryByText('May suit:')).toBeNull();
  });

  it('opening an example shows who it suits, and Advanced stays folded until opened', () => {
    render(<PopularSplits />);
    fireEvent.click(header('Push / pull / legs'));
    expect(screen.getByText('Muscles trained:')).toBeTruthy();
    expect(screen.getByText('May suit:')).toBeTruthy();
    expect(screen.getByText('Keep in mind:')).toBeTruthy();
    expect(screen.queryByText(/unique exercises/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }));
    expect(screen.getByText(/unique exercises/)).toBeTruthy();
  });

  it('Select opens the example in the builder', () => {
    render(<PopularSplits />);
    fireEvent.click(header('Upper / lower'));
    fireEvent.click(screen.getByRole('button', { name: 'Select Upper / lower' }));
    expect(loadDraft()?.from).toBe('upper-lower-4');
    expect(location.hash).toBe('#/build');
  });

  it('asks before replacing a split being built; Cancel keeps it, Replace swaps it', async () => {
    saveDraft(exampleDraft('full-body'));
    render(<PopularSplits />);
    fireEvent.click(header('Upper / lower'));
    fireEvent.click(screen.getByRole('button', { name: 'Select Upper / lower' }));
    const dialog = await screen.findByRole('dialog', { name: 'Replace your unfinished split?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(loadDraft()?.from).toBe('full-body');
    fireEvent.click(screen.getByRole('button', { name: 'Select Upper / lower' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace' }));
    expect(loadDraft()?.from).toBe('upper-lower-4');
    expect(location.hash).toBe('#/build');
  });
});
