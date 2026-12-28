import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFsStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import { DataFileError } from '../../data/tauri-fs';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreContextProvider } from '../storeContext';
import { StoreProvider } from '../StoreProvider';
import type { StoreProviderState } from '../useStoreProviderState';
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

/** A folder whose `.coach.json` can be changed under the open screen, then everything re-read, as on window focus. */
function setupOpened(files: Record<string, string> = good) {
  const fs = memoryFs({ ...files });
  const store = createFsStore(fs, {});
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <StoreContextProvider value={{ fs, store, changeFolder: () => undefined } as unknown as StoreProviderState}>
        <FolderGate keepOpen={false}>
          <input aria-label="note" />
        </FolderGate>
      </StoreContextProvider>
    </QueryClientProvider>,
  );
  return { fs, client, reread: () => act(() => client.invalidateQueries()) };
}

describe('FolderGate', () => {
  it.each([
    ['cannot be read', 'not json'],
    ['is gone', null],
  ])('keeps the open screen and what is typed when .coach.json %s on a later check', async (_, text) => {
    const { fs, client, reread } = setupOpened();
    const input = await screen.findByLabelText<HTMLInputElement>('note');
    await waitFor(() => expect(client.getQueryData(['data', 'folder'])).toBe(true));
    fireEvent.change(input, { target: { value: 'typed' } });

    if (text === null) await fs.remove('.coach.json');
    else await fs.writeText('.coach.json', text);
    await reread();

    expect(await screen.findByText("Some of your data couldn't be read.")).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('note').value).toBe('typed');

    await fs.writeText('.coach.json', good['.coach.json']);
    await reread();
    await waitFor(() => expect(screen.queryByText("Some of your data couldn't be read.")).toBeNull());
    expect(screen.getByLabelText<HTMLInputElement>('note').value).toBe('typed');
  });

  it('says a folder without .coach.json is not a coach folder, and offers another', async () => {
    setup({});
    expect(await screen.findByText(/isn't a coach data folder/)).toBeTruthy();
    expect(screen.queryByText('the screen')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Change data folder' }));
    expect(useDataFolderStore.getState().dir).toBeNull();
  });

  it('never shows the screens of a folder that is not a coach folder while it is read again', async () => {
    const { fs, client } = setupOpened({});
    expect(await screen.findByText(/isn't a coach data folder/)).toBeTruthy();
    let answer: (found: boolean) => void = () => undefined;
    fs.exists = () => new Promise<boolean>(resolve => (answer = resolve));
    let reread: Promise<void> = Promise.resolve();
    act(() => {
      reread = client.invalidateQueries();
    });
    await waitFor(() => expect(client.isFetching()).toBe(1));
    expect(screen.queryByLabelText('note')).toBeNull();
    expect(screen.getByText(/isn't a coach data folder/)).toBeTruthy();
    await act(async () => {
      answer(false);
      await reread;
    });
    expect(screen.queryByLabelText('note')).toBeNull();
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
