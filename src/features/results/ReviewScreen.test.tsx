import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { useSettingsStore } from '../../shared/settings';
import { sampleFiles } from '../../data/sample';
import { stubNoAnimation } from '../../ui/noAnimation';
import { ReviewContainer } from './ReviewContainer';

beforeAll(stubNoAnimation);
afterEach(cleanup);

function renderReview(id: string) {
  const store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ReviewContainer store={store} id={id} />
    </QueryClientProvider>,
  );
}

describe('ReviewScreen', () => {
  it('shows the period, the analysis, the lifts with their trend and the decisions', async () => {
    renderReview('2026-W50');
    expect(await screen.findByText('1 Dec – 10 Dec 2026')).toBeTruthy();
    expect(screen.getByText('2 sessions')).toBeTruthy();
    expect(screen.getByText('2 exercises')).toBeTruthy();
    expect(screen.getByText(/^Grew:/)).toBeTruthy();
    const lifts = screen.getByRole('region', { name: 'Lifts' });
    expect(within(lifts).getByText('Underhand Lat Pulldown')).toBeTruthy();
    expect(within(lifts).getAllByText('Up')).toHaveLength(2);
    expect(screen.getByText('applied 2026-12-10')).toBeTruthy();
    expect(screen.getByText('undecided')).toBeTruthy();
  });

  it('shows the lifts in pounds when the units are imperial', async () => {
    useSettingsStore.setState({ units: 'imperial' });
    try {
      renderReview('2026-W50');
      const lifts = await screen.findByRole('region', { name: 'Lifts' });
      expect(lifts.textContent).toContain('First 132.3 × 9');
      expect(lifts.textContent).not.toContain('First 60 × 9');
    } finally {
      useSettingsStore.setState({ units: 'metric' });
    }
  });

  it('opens the full stats report on a tap', async () => {
    renderReview('2026-W50');
    fireEvent.click(await screen.findByRole('button', { name: 'Full stats report' }));
    expect(await screen.findByText(/e1RM 80\.0 kg/)).toBeTruthy();
  });

  it('shows the stats report in pounds when the units are imperial', async () => {
    useSettingsStore.setState({ units: 'imperial' });
    try {
      renderReview('2026-W50');
      fireEvent.click(await screen.findByRole('button', { name: 'Full stats report' }));
      expect(await screen.findByText(/e1RM 176\.4 lb/)).toBeTruthy();
    } finally {
      useSettingsStore.setState({ units: 'metric' });
    }
  });

  it('shows loading rows first', () => {
    renderReview('2026-W50');
    expect(screen.getByLabelText('Loading the review')).toBeTruthy();
  });

  it('says there is no such review, in an error bar', async () => {
    renderReview('1999-W01');
    expect(await screen.findByText('There is no review "1999-W01".')).toBeTruthy();
  });
});
