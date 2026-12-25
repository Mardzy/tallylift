// The exercise peek over a screen (#739, #740, #741): opening it leaves the screen mounted with what was typed, and it
// closes with the X, a swipe, Back, and when Edit moves to another page.
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useExercisePeek } from '../../shared/exercise-peek';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layersAre } from '../../ui/useBackToClose/layers';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { ExercisePeekHost } from './ExercisePeekHost';

beforeAll(stubNoAnimation);
beforeEach(async () => {
  localStorage.clear();
  location.hash = '#/today';
  await new Promise(done => setTimeout(done)); // the hashchange of that move must land before a peek opens
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
});
afterEach(async () => {
  cleanup();
  await layersAre(0);
});

function Workout() {
  const peek = useExercisePeek();
  return (
    <>
      <input aria-label="Reps" defaultValue="" />
      <button onClick={() => peek.open('Cable Curl')}>Details</button>
    </>
  );
}

async function openPeek() {
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={createQueryClient()}>
        <StoreProvider>
          <ExercisePeekHost>
            <Workout />
          </ExercisePeekHost>
        </StoreProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
  const reps = screen.getByRole('textbox', { name: 'Reps' }) as HTMLInputElement;
  fireEvent.change(reps, { target: { value: '9' } });
  fireEvent.click(screen.getByRole('button', { name: 'Details' }));
  const dialog = await screen.findByRole('dialog', { name: 'Cable Curl' });
  return { reps, dialog };
}

describe('ExercisePeekHost', () => {
  it('opens the exercise over the screen without navigating, and keeps what was typed', async () => {
    const { reps } = await openPeek();
    expect(location.hash).toBe('#/today');
    expect(reps.isConnected).toBe(true);
    expect(reps.value).toBe('9');
  });

  it('closes with the X and the screen is as it was', async () => {
    const { reps } = await openPeek();
    fireEvent.click(screen.getByRole('button', { name: 'Close exercise' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(reps.value).toBe('9');
    expect(location.hash).toBe('#/today');
  });

  it('closes with a swipe left', async () => {
    const { dialog } = await openPeek();
    fireEvent.touchStart(dialog, { touches: [{ clientX: 300, clientY: 400 }] });
    fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 120, clientY: 410 }] });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes with a swipe down from the top of the content', async () => {
    const { dialog } = await openPeek();
    fireEvent.touchStart(dialog, { touches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 205, clientY: 260 }] });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes with the system Back and stays on the screen', async () => {
    const { reps } = await openPeek();
    await layersAre(1);
    history.back();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(location.hash).toBe('#/today');
    expect(reps.value).toBe('9');
  });

  it('Edit leaves for the form and closes the peek', async () => {
    await openPeek();
    fireEvent.click(screen.getByRole('link', { name: 'Edit exercise' }));
    await waitFor(() => expect(location.hash).toBe('#/exercises/Cable%20Curl/edit'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
