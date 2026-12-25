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

// Fluent's modal (tabster) hides the surfaces under the open one from the accessibility tree on a 250 ms timer, and
// under load that can land on the peek or the confirm after the fact, and an element hidden that way has no accessible
// name (#778). These tests ask whether a dialog is open, not what the accessibility tree says, so they look in the DOM.
const confirmTitle = 'Delete Temp Move?';
const peek = () => document.querySelector('[role="dialog"][aria-label="Temp Move"]');

const askDelete = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
  await screen.findByText(confirmTitle);
  return screen.getByText(confirmTitle).closest<HTMLElement>('[role="dialog"]')!;
};

describe('ExercisePeek', () => {
  it('Back closes the confirm first and keeps the peek', async () => {
    const onClose = show();
    await askDelete();
    await layersAre(2);
    history.back();
    await waitFor(() => expect(screen.queryByText(confirmTitle)).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
    expect(peek()).not.toBeNull();
    await layersAre(1);
  });

  it('Delete removes the exercise and closes the peek, leaving no history layer behind', async () => {
    const onClose = show();
    const confirm = await askDelete();
    fireEvent.click(within(confirm).getByRole('button', { name: 'Delete', hidden: true }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect((await store.readExerciseNames())['Temp Move']).toBeUndefined();
    expect(location.hash).not.toBe('#/exercises');
    cleanup();
    await layersAre(0);
  });
});
