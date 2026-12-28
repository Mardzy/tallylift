import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DataFileError } from '../../data/tauri-fs';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { FolderGate } from './FolderGate';

function Failing() {
  useQuery({ queryKey: ['data', 'broken'], queryFn: () => Promise.reject(new DataFileError('program.md: bad file')) });
  return <p>the screen</p>;
}

function NoLog() {
  const q = useQuery({ queryKey: ['data', 'session'], queryFn: () => Promise.reject(new Error('no log file')) });
  return <p>{q.isError ? 'failed' : 'loading'}</p>;
}

const setup = (files: Record<string, string>, { keepOpen = false, child = <p>the screen</p> } = {}) => {
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: files });
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <StoreProvider>
        <FolderGate keepOpen={keepOpen}>{child}</FolderGate>
      </StoreProvider>
    </QueryClientProvider>,
  );
};

const good = { '.coach.json': '{"default_athlete":"me"}' };

beforeEach(() => {
  localStorage.clear();
});
afterEach(cleanup);

describe('FolderGate', () => {
  it('says a folder without .coach.json is not a coach folder, and offers another', async () => {
    setup({});
    expect(await screen.findByText(/isn't a coach data folder/)).toBeTruthy();
    expect(screen.queryByText('the screen')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Change data folder' }));
    expect(useDataFolderStore.getState().dir).toBeNull();
  });

  it('gives the reason when .coach.json names no athlete', async () => {
    setup({ '.coach.json': '{}' });
    expect(await screen.findByText(/no default_athlete/)).toBeTruthy();
  });

  it('shows the screen for a coach folder', async () => {
    setup(good);
    expect(await screen.findByText('the screen')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Change data folder' })).toBeNull();
  });

  it('offers another folder when a read on the screen fails', async () => {
    setup(good, { child: <Failing /> });
    expect(await screen.findByRole('button', { name: 'Change data folder' })).toBeTruthy();
    expect(screen.getByText('the screen')).toBeTruthy();
  });

  it('says nothing about a day that just has no log', async () => {
    setup(good, { child: <NoLog /> });
    await waitFor(() => expect(screen.getByText('failed')).toBeTruthy());
    expect(screen.queryByRole('button', { name: 'Change data folder' })).toBeNull();
  });

  it('leaves More and Settings reachable', async () => {
    setup({}, { keepOpen: true });
    expect(await screen.findByText('the screen')).toBeTruthy();
  });
});
