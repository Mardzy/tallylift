// The exercise peek's Delete (#739): the confirm sits over the peek, each with its own Back layer.
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { setSettings } from '../../shared/settings';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layersAre } from '../../ui/useBackToClose/layers';
import { ExercisePeekContainer } from './ExercisePeekContainer';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(async () => {
  setSettings({ units: 'metric', leftHanded: false });
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  await store.saveExercise('Temp Move', { name: 'Temp Move', kit: '', side: '', custom: true });
});
afterEach(async () => {
  cleanup();
  await layersAre(0);
});

function show() {
  const onClose = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={client}>
        <ExercisePeekContainer store={store} id="Temp Move" onClose={onClose} />
      </QueryClientProvider>
    </FluentProvider>,
  );
  return onClose;
}

const askDelete = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  return screen.findByRole('dialog', { name: 'Delete Temp Move?' });
};

describe('ExercisePeek', () => {
  it('Back closes the confirm first and keeps the peek', async () => {
    const onClose = show();
    await askDelete();
    await layersAre(2);
    history.back();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Delete Temp Move?' })).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Temp Move' })).toBeTruthy();
    await layersAre(1);
  });

  it('Delete removes the exercise and closes the peek, leaving no history layer behind', async () => {
    const onClose = show();
    const confirm = await askDelete();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect((await store.readExerciseNames())['Temp Move']).toBeUndefined();
    expect(location.hash).not.toBe('#/exercises');
    cleanup();
    await layersAre(0);
  });
});
